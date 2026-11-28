import { describe, expect, it, vi } from 'vitest'
import { MIC_CONSTRAINTS, createSimulatorEngine } from './engine'
import { BANK_LAYOUT, designBank } from './filterBank'
import { simulatedLossDb } from './rules'

// A minimal stand-in for the Web Audio API: it records the graph and the parameter changes.

class FakeParam {
  value = 0
  setTargetAtTime(value: number) {
    this.value = value
    return this
  }
}

class FakeNode {
  outputs: FakeNode[] = []
  connect(node: FakeNode) {
    this.outputs.push(node)
    return node
  }
  disconnect() {
    this.outputs = []
  }
}

class FakeBiquad extends FakeNode {
  type = 'lowpass'
  frequency = new FakeParam()
  Q = new FakeParam()
  gain = new FakeParam()
}

class FakeGain extends FakeNode {
  gain = new FakeParam()
}

class FakeCompressor extends FakeNode {
  threshold = new FakeParam()
  knee = new FakeParam()
  ratio = new FakeParam()
  attack = new FakeParam()
  release = new FakeParam()
}

class FakeBufferSource extends FakeNode {
  buffer: unknown = null
  loop = false
  startedWith: number[] | null = null
  stopped = false
  start(...args: number[]) {
    this.startedWith = args
  }
  stop() {
    this.stopped = true
  }
}

class FakeContext {
  sampleRate = 48000
  currentTime = 0
  destination = new FakeNode()
  closed = false
  gains: FakeGain[] = []
  biquads: FakeBiquad[] = []
  sources: FakeBufferSource[] = []
  createGain() {
    const node = new FakeGain()
    this.gains.push(node)
    return node
  }
  createBiquadFilter() {
    const node = new FakeBiquad()
    this.biquads.push(node)
    return node
  }
  createBufferSource() {
    const node = new FakeBufferSource()
    this.sources.push(node)
    return node
  }
  createMediaStreamSource() {
    return new FakeNode()
  }
  createDynamicsCompressor() {
    return new FakeCompressor()
  }
  decodeAudioData() {
    return Promise.resolve({ duration: 28.8 })
  }
  resume() {
    return Promise.resolve()
  }
  close() {
    this.closed = true
    return Promise.resolve()
  }
}

function fakeStream() {
  const track = { stop: vi.fn() }
  return { track, stream: { getTracks: () => [track] } as unknown as MediaStream }
}

function setup() {
  const ctx = new FakeContext()
  const mic = fakeStream()
  const getUserMedia = vi.fn(() => Promise.resolve(mic.stream))
  const fetchBytes = vi.fn(() => Promise.resolve(new ArrayBuffer(8)))
  const engine = createSimulatorEngine({
    createContext: () => ctx as unknown as AudioContext,
    getUserMedia,
    fetchBytes,
  })
  return { ctx, mic, getUserMedia, fetchBytes, engine }
}

describe('the simulator engine', () => {
  it('opens the mic with echo cancellation, noise suppression and auto gain all off', async () => {
    const { engine, getUserMedia } = setup()
    await engine.startMic()
    expect(getUserMedia).toHaveBeenCalledWith(MIC_CONSTRAINTS)
    expect(MIC_CONSTRAINTS.audio).toEqual({ echoCancellation: false, noiseSuppression: false, autoGainControl: false })
    expect(MIC_CONSTRAINTS.video).toBe(false)
  })

  it('chains the filters of the bank, in order, to the speakers', async () => {
    const { engine, ctx } = setup()
    await engine.playClip('/audio/restaurant/dinner.mp3')
    expect(ctx.biquads.map((f) => [f.type, f.frequency.value])).toEqual(BANK_LAYOUT.map((b) => [b.type, b.frequency]))
    const input = ctx.gains[0]
    expect(input.outputs).toEqual([ctx.biquads[0]])
    ctx.biquads.slice(0, -1).forEach((filter, i) => expect(filter.outputs).toEqual([ctx.biquads[i + 1]]))
    expect(ctx.biquads.at(-1)?.outputs).toEqual([ctx.destination])
    expect(ctx.sources[0].outputs).toEqual([input])
    expect(ctx.sources[0].loop).toBe(true)
  })

  it('sets the filter gains of the bank designed for the loss', async () => {
    const { engine, ctx } = setup()
    const loss = simulatedLossDb('male', 55, 70, false)
    engine.setLoss(loss)
    await engine.playClip('/audio/restaurant/dinner.mp3')
    const expected = designBank(loss, ctx.sampleRate).map((b) => b.gain)
    ctx.biquads.forEach((filter, i) => expect(filter.gain.value).toBeCloseTo(expected[i], 10))

    engine.setLoss(simulatedLossDb('male', 55, 70, true))
    const aided = designBank(simulatedLossDb('male', 55, 70, true), ctx.sampleRate).map((b) => b.gain)
    ctx.biquads.forEach((filter, i) => expect(filter.gain.value).toBeCloseTo(aided[i], 10))
  })

  it('pauses the clip and plays it again from where it stopped', async () => {
    const { engine, ctx, fetchBytes } = setup()
    await engine.playClip('/audio/restaurant/dinner.mp3')
    ctx.currentTime = 5
    engine.pauseClip()
    expect(ctx.sources[0].stopped).toBe(true)
    expect(engine.clipTime()).toBeCloseTo(5)
    ctx.currentTime = 9
    await engine.playClip('/audio/restaurant/dinner.mp3')
    expect(ctx.sources[1].startedWith).toEqual([0, 5])
    ctx.currentTime = 10
    expect(engine.clipTime()).toBeCloseTo(6)
    expect(fetchBytes).toHaveBeenCalledTimes(1)
  })

  it('does not start a clip that was paused while it loaded', async () => {
    const ctx = new FakeContext()
    let release: (bytes: ArrayBuffer) => void = () => {}
    const download = new Promise<ArrayBuffer>((resolve) => (release = resolve))
    const engine = createSimulatorEngine({
      createContext: () => ctx as unknown as AudioContext,
      getUserMedia: () => Promise.reject(new Error('unused')),
      fetchBytes: () => download,
    })
    const playing = engine.playClip('/audio/restaurant/dinner.mp3')
    engine.pauseClip()
    release(new ArrayBuffer(8))
    expect(await playing).toBe(false)
    expect(ctx.sources).toHaveLength(0)
    expect(await engine.playClip('/audio/restaurant/dinner.mp3')).toBe(true)
  })

  it('stops the clip when the mic turns on, and stops the mic tracks when it turns off', async () => {
    const { engine, ctx, mic } = setup()
    await engine.playClip('/audio/restaurant/dinner.mp3')
    await engine.startMic()
    expect(ctx.sources[0].stopped).toBe(true)
    engine.stopMic()
    expect(mic.track.stop).toHaveBeenCalled()
  })

  it('closes a mic that opens after it was turned off', async () => {
    const { ctx, mic } = setup()
    let resolve: (stream: MediaStream) => void = () => {}
    const engine = createSimulatorEngine({
      createContext: () => ctx as unknown as AudioContext,
      getUserMedia: () => new Promise((r) => (resolve = r)),
      fetchBytes: () => Promise.resolve(new ArrayBuffer(8)),
    })
    const starting = engine.startMic()
    await Promise.resolve()
    engine.stopMic()
    resolve(mic.stream)
    await starting
    expect(mic.track.stop).toHaveBeenCalled()
  })

  it('closes the audio context when disposed', async () => {
    const { engine, ctx } = setup()
    await engine.playClip('/audio/restaurant/dinner.mp3')
    engine.dispose()
    expect(ctx.closed).toBe(true)
    expect(ctx.sources[0].stopped).toBe(true)
  })
})
