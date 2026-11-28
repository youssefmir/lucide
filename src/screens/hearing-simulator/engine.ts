// The audio of the hearing simulator: a source (the dinner clip or the live mic) played
// through the filter bank, in one AudioContext. Mic and clip stay in the browser.

import { BANK_LAYOUT, designBank, type Band } from './filterBank'
import { ISO_FREQUENCIES } from './iso7029'

/**
 * The mic as it is: echo cancellation, noise suppression and auto gain all off, so the
 * room reaches the filters untouched. Wired headphones only (the screen asks first).
 */
export const MIC_CONSTRAINTS: MediaStreamConstraints = {
  audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  video: false,
}

/** Laptop mics are quiet with auto gain off: +6 dB, then a limiter against sudden bangs. */
const MIC_GAIN = 2
/** Time constant of the gain changes, in seconds: smooth enough to drag the slider live. */
const GAIN_TIME_CONSTANT = 0.04

export interface EngineDeps {
  createContext: () => AudioContext
  getUserMedia: (constraints: MediaStreamConstraints) => Promise<MediaStream>
  fetchBytes: (url: string) => Promise<ArrayBuffer>
}

const browserDeps: EngineDeps = {
  createContext: () => new AudioContext({ latencyHint: 'interactive' }),
  getUserMedia: (constraints) => {
    if (!navigator.mediaDevices?.getUserMedia) return Promise.reject(new MicUnavailableError())
    return navigator.mediaDevices.getUserMedia(constraints)
  },
  fetchBytes: async (url) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Could not load ${url}: ${response.status}`)
    return response.arrayBuffer()
  },
}

/** No mic API: an old browser, or a page not served over HTTPS. */
export class MicUnavailableError extends Error {
  constructor() {
    super('This browser cannot open the mic here.')
    this.name = 'MicUnavailableError'
  }
}

export interface SimulatorEngine {
  /** The loss to play, in dB per ISO 7029 frequency. Changes glide, so a slider can drive it. */
  setLoss: (lossDb: readonly number[]) => void
  /** Starts fetching the clip, before the first tap. */
  preload: (url: string) => void
  /**
   * Plays the clip in a loop, from where it was paused. Stops the mic.
   * Resolves to false when a pause or the mic cancelled it while it loaded.
   */
  playClip: (url: string) => Promise<boolean>
  pauseClip: () => void
  /** Seconds into the clip. */
  clipTime: () => number
  /** Opens the mic and plays it through the filters. Pauses the clip. False if cancelled. */
  startMic: () => Promise<boolean>
  stopMic: () => void
  /** Stops everything and closes the AudioContext. */
  dispose: () => void
  /**
   * The sound before and after the filters, for the live spectrum (Spectrum.tsx). Null until the
   * first sound plays, or where the browser has no analyser.
   */
  analysers: () => { before: AnalyserNode; after: AnalyserNode } | null
}

interface Graph {
  ctx: AudioContext
  input: GainNode
  filters: BiquadFilterNode[]
  before: AnalyserNode | null
  after: AnalyserNode | null
}

/** Taps a node for the spectrum, without changing what reaches the ears. */
function tap(ctx: AudioContext, node: AudioNode): AnalyserNode | null {
  if (typeof (ctx as Partial<AudioContext>).createAnalyser !== 'function') return null
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 4096
  analyser.smoothingTimeConstant = 0.8
  analyser.minDecibels = -110
  analyser.maxDecibels = -10
  node.connect(analyser)
  return analyser
}

export function createSimulatorEngine(deps: Partial<EngineDeps> = {}): SimulatorEngine {
  const { createContext, getUserMedia, fetchBytes } = { ...browserDeps, ...deps }
  let graph: Graph | null = null
  let loss: readonly number[] = ISO_FREQUENCIES.map(() => 0)
  const designs = new Map<string, Band[]>()

  let bytes: Promise<ArrayBuffer> | null = null
  let buffer: Promise<AudioBuffer> | null = null
  let clip: AudioBufferSourceNode | null = null
  let clipDuration = 0
  let clipStartedAt = 0
  let clipOffset = 0

  let micStream: MediaStream | null = null
  let micNodes: AudioNode[] = []

  /** Bumped by every start and stop, so a start that finishes late knows it was cancelled. */
  let generation = 0

  function design(sampleRate: number): Band[] {
    const key = `${sampleRate}|${loss.map((v) => v.toFixed(2)).join(',')}`
    let bands = designs.get(key)
    if (!bands) {
      bands = designBank(loss, sampleRate)
      if (designs.size > 400) designs.clear()
      designs.set(key, bands)
    }
    return bands
  }

  function applyLoss(immediate: boolean) {
    if (!graph) return
    const { ctx, filters } = graph
    design(ctx.sampleRate).forEach((band, i) => {
      const gain = filters[i].gain
      if (immediate) gain.value = band.gain
      else gain.setTargetAtTime(band.gain, ctx.currentTime, GAIN_TIME_CONSTANT)
    })
  }

  function ensureGraph(): Graph {
    if (graph) return graph
    const ctx = createContext()
    const input = ctx.createGain()
    const filters = BANK_LAYOUT.map((spec) => {
      const filter = ctx.createBiquadFilter()
      filter.type = spec.type
      filter.frequency.value = spec.frequency
      filter.Q.value = spec.Q
      return filter
    })
    let node: AudioNode = input
    for (const filter of filters) {
      node.connect(filter)
      node = filter
    }
    node.connect(ctx.destination)
    graph = { ctx, input, filters, before: tap(ctx, input), after: tap(ctx, node) }
    applyLoss(true)
    return graph
  }

  function loadBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer> {
    if (!bytes) bytes = fetchBytes(url)
    if (!buffer) {
      // decodeAudioData detaches its input: decode a copy, so the bytes stay usable.
      buffer = bytes.then((data) => ctx.decodeAudioData(data.slice(0)))
      buffer.catch(() => {
        bytes = null
        buffer = null
      })
    }
    return buffer
  }

  function stopClipSource() {
    if (!clip || !graph) return
    clipOffset = currentClipTime()
    clip.stop()
    clip.disconnect()
    clip = null
  }

  function currentClipTime(): number {
    if (!clip || !graph || clipDuration === 0) return clipOffset
    return (graph.ctx.currentTime - clipStartedAt) % clipDuration
  }

  function stopMicNodes() {
    micNodes.forEach((n) => n.disconnect())
    micNodes = []
    micStream?.getTracks().forEach((track) => track.stop())
    micStream = null
  }

  return {
    setLoss(lossDb) {
      loss = [...lossDb]
      applyLoss(false)
    },

    preload(url) {
      if (!bytes) {
        bytes = fetchBytes(url)
        bytes.catch(() => {
          bytes = null
        })
      }
    },

    async playClip(url) {
      const run = ++generation
      const { ctx, input } = ensureGraph()
      stopMicNodes()
      await ctx.resume()
      const audio = await loadBuffer(ctx, url)
      if (clip) return true
      if (run !== generation) return false
      const source = ctx.createBufferSource()
      source.buffer = audio
      source.loop = true
      source.connect(input)
      clipDuration = audio.duration
      const offset = clipOffset % clipDuration
      source.start(0, offset)
      clipStartedAt = ctx.currentTime - offset
      clip = source
      return true
    },

    pauseClip() {
      generation++
      stopClipSource()
    },

    clipTime: currentClipTime,

    async startMic() {
      const run = ++generation
      const { ctx, input } = ensureGraph()
      stopClipSource()
      await ctx.resume()
      const stream = await getUserMedia(MIC_CONSTRAINTS)
      if (run !== generation) {
        stream.getTracks().forEach((track) => track.stop())
        return false
      }
      stopMicNodes()
      const source = ctx.createMediaStreamSource(stream)
      const gain = ctx.createGain()
      gain.gain.value = MIC_GAIN
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -10
      limiter.knee.value = 0
      limiter.ratio.value = 20
      limiter.attack.value = 0.002
      limiter.release.value = 0.2
      source.connect(gain)
      gain.connect(limiter)
      limiter.connect(input)
      micStream = stream
      micNodes = [source, gain, limiter]
      return true
    },

    stopMic() {
      generation++
      stopMicNodes()
    },

    dispose() {
      generation++
      stopClipSource()
      stopMicNodes()
      if (graph) void graph.ctx.close().catch(() => {})
      graph = null
    },

    analysers() {
      return graph?.before && graph.after ? { before: graph.before, after: graph.after } : null
    },
  }
}
