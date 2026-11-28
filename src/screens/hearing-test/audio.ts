// Web Audio playback for the hearing test, with a single AudioContext for the whole section.
// The speech-shaped noise loops at a fixed level; a triplet is three digit recordings with short
// gaps, at a gain set by the signal-to-noise ratio (timing.ts). The recordings and the noise share
// one RMS level (scripts/audio-digits/build_audio.py), so the gain ratio is the SNR.
// Nothing is recorded: the test only plays sound.
import { DIGITS } from './din'
import { levels, TRIPLET_TIMING, tripletPlan } from './timing'

export type Ear = 'left' | 'right'

export interface PlayOptions {
  signal?: AbortSignal
  /** Seconds before the sound starts. */
  delay?: number
}

export interface HearingAudio {
  /** Downloads and decodes the recordings, once. */
  load(): Promise<void>
  /** Plays a triplet in noise. Resolves once the noise has stopped; rejects if aborted. */
  playTriplet(digits: readonly number[], snr: number, options?: PlayOptions): Promise<void>
  /** Three short beeps in one ear, for the headphones check. */
  playBeeps(ear: Ear, options?: PlayOptions): Promise<void>
  /** Overall volume, 0 to 1. It scales the voice and the noise alike, so the SNR does not move. */
  setVolume(volume: number): void
  close(): void
}

const AUDIO_BASE = '/audio/'
const FILES = [...DIGITS.map((d) => `digits/${d}.wav`), 'noise.wav']
const BEEP = { hz: 1000, level: 0.06, count: 3, onS: 0.15, offS: 0.12, rampS: 0.01 }
const START_DELAY_S = 0.05
const ABORT_FADE_S = 0.015

let downloads: Promise<Map<string, ArrayBuffer>> | null = null

/** Downloads the recordings once per page. It needs no AudioContext, so it can start early. */
export function prefetchHearingAudio(base = AUDIO_BASE): Promise<Map<string, ArrayBuffer>> {
  if (!downloads) {
    const pending = Promise.all(
      FILES.map(async (file) => {
        const response = await fetch(base + file)
        if (!response.ok) throw new Error(`Could not load ${file}: HTTP ${response.status}`)
        return [file, await response.arrayBuffer()] as const
      }),
    ).then((entries) => new Map(entries))
    downloads = pending
    // A failed download can be tried again.
    pending.catch(() => {
      if (downloads === pending) downloads = null
    })
  }
  return downloads
}

interface Recordings {
  digits: Map<number, AudioBuffer>
  noise: AudioBuffer
}

/** Creates the AudioContext. Call it from a tap or a click, so the browser lets it play. */
export function createHearingAudio(volume = 1, base = AUDIO_BASE): HearingAudio {
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  const master = new GainNode(ctx, { gain: volume })
  master.connect(ctx.destination)
  let recordings: Promise<Recordings> | null = null

  function decoded(): Promise<Recordings> {
    if (!recordings) {
      const pending = prefetchHearingAudio(base).then(async (files) => {
        // decodeAudioData takes ownership of its buffer: give it a copy, so a later context can
        // decode the same download.
        const decode = (file: string) => ctx.decodeAudioData(files.get(file)!.slice(0))
        const digits = new Map<number, AudioBuffer>()
        for (const digit of DIGITS) digits.set(digit, await decode(`digits/${digit}.wav`))
        return { digits, noise: await decode('noise.wav') }
      })
      recordings = pending
      pending.catch(() => {
        if (recordings === pending) recordings = null
      })
    }
    return recordings
  }

  async function wake() {
    if (ctx.state === 'suspended') await ctx.resume()
  }

  /**
   * Waits for `clock` to end. On abort, fades the gains out and stops the sources at once.
   * If the clock never ends (the output device went away), gives up a little after `endsAt`.
   */
  function settle(
    clock: AudioScheduledSourceNode,
    sources: AudioScheduledSourceNode[],
    gains: GainNode[],
    endsAt: number,
    signal?: AbortSignal,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      let settled = false
      const finish = (error?: Error) => {
        if (settled) return
        settled = true
        window.clearTimeout(watchdog)
        signal?.removeEventListener('abort', onAbort)
        if (error) {
          const now = ctx.currentTime
          for (const gain of gains) {
            gain.gain.cancelScheduledValues(now)
            gain.gain.setValueAtTime(gain.gain.value, now)
            gain.gain.linearRampToValueAtTime(0, now + ABORT_FADE_S)
          }
          for (const source of sources) {
            try {
              source.stop(now + ABORT_FADE_S + 0.005)
            } catch {
              // Already stopped.
            }
          }
          reject(error)
        } else {
          resolve()
        }
      }
      const onAbort = () => finish(new DOMException('The sound was stopped.', 'AbortError'))
      clock.onended = () => finish()
      signal?.addEventListener('abort', onAbort, { once: true })
      const watchdog = window.setTimeout(
        () => finish(new Error('The sound did not finish playing.')),
        (endsAt - ctx.currentTime + 2) * 1000,
      )
    })
  }

  async function playTriplet(digits: readonly number[], snr: number, { signal, delay = START_DELAY_S }: PlayOptions = {}) {
    const { digits: voices, noise } = await decoded()
    await wake()
    signal?.throwIfAborted()
    const buffers = digits.map((digit) => {
      const buffer = voices.get(digit)
      if (!buffer) throw new Error(`No recording for the digit ${digit}.`)
      return buffer
    })
    const plan = tripletPlan(buffers.map((b) => b.duration))
    const gain = levels(snr)
    const { fadeS } = TRIPLET_TIMING
    const start = ctx.currentTime + delay
    const end = start + plan.end

    const noiseGain = new GainNode(ctx, { gain: 0 })
    noiseGain.gain.setValueAtTime(0, start)
    noiseGain.gain.linearRampToValueAtTime(gain.noise, start + fadeS)
    noiseGain.gain.setValueAtTime(gain.noise, end - fadeS)
    noiseGain.gain.linearRampToValueAtTime(0, end)
    noiseGain.connect(master)
    const noiseSource = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true })
    noiseSource.connect(noiseGain)
    // A different stretch of the loop each time.
    noiseSource.start(start, Math.random() * noise.duration)
    noiseSource.stop(end)

    const voiceGain = new GainNode(ctx, { gain: gain.digits })
    voiceGain.connect(master)
    const voiceSources = buffers.map((buffer, i) => {
      const source = new AudioBufferSourceNode(ctx, { buffer })
      source.connect(voiceGain)
      source.start(start + plan.digitStarts[i])
      return source
    })

    return settle(noiseSource, [noiseSource, ...voiceSources], [noiseGain, voiceGain], end, signal)
  }

  async function playBeeps(ear: Ear, { signal, delay = START_DELAY_S }: PlayOptions = {}) {
    await wake()
    signal?.throwIfAborted()
    const start = ctx.currentTime + delay
    const period = BEEP.onS + BEEP.offS
    const end = start + BEEP.count * period
    const pan = new StereoPannerNode(ctx, { pan: ear === 'left' ? -1 : 1 })
    pan.connect(master)
    const envelope = new GainNode(ctx, { gain: 0 })
    envelope.connect(pan)
    for (let i = 0; i < BEEP.count; i++) {
      const on = start + i * period
      envelope.gain.setValueAtTime(0, on)
      envelope.gain.linearRampToValueAtTime(BEEP.level, on + BEEP.rampS)
      envelope.gain.setValueAtTime(BEEP.level, on + BEEP.onS - BEEP.rampS)
      envelope.gain.linearRampToValueAtTime(0, on + BEEP.onS)
    }
    const tone = new OscillatorNode(ctx, { frequency: BEEP.hz })
    tone.connect(envelope)
    tone.start(start)
    tone.stop(end)
    return settle(tone, [tone], [envelope], end, signal)
  }

  return {
    load: async () => {
      await decoded()
    },
    playTriplet,
    playBeeps,
    setVolume: (value) => master.gain.setTargetAtTime(Math.min(1, Math.max(0, value)), ctx.currentTime, 0.02),
    close: () => {
      void ctx.close().catch(() => {})
    },
  }
}
