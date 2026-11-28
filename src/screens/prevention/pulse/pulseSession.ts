// The camera session behind the pulse: the webcam in the page, the face tracker (MediaPipe Face
// Landmarker, run on this device), the mean skin colour of the forehead and cheeks each frame
// (skinRegions.ts), and the pulse from the POS method once the signal is good enough (rppg.ts).
// Frames are dropped as soon as they are averaged: nothing leaves the browser.
// Adapted from Pulsar (github.com/4woken/Health-Monitoring-Software), src/camera/pulse/pulseSession.ts:
// one session per reading on the visible video, the tracker from the CDN like the other camera
// checks, and Lucide's hints.

import { BpmSmoother, RPPG, estimate, type RgbSample } from './rppg'
import { averageSkin, headMotion, PULSE_MOTION_LIMIT, regionPolygons, type FacePoint } from './skinRegions'

const TASKS_PACKAGE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21'
const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

interface FaceTask {
  detectForVideo(video: HTMLVideoElement, time: number): { faceLandmarks: FacePoint[][] }
  close(): void
}

export type PulsePhase = 'loading' | 'searching' | 'still' | 'warming' | 'measuring' | 'error'

export interface PulseReading {
  phase: PulsePhase
  /** Plain words for the screen. */
  message: string
  /** Live pulse in beats a minute, as soon as there is an estimate. */
  bpm: number | null
  /** The estimate is clear enough to keep. */
  steady: boolean
  /** Signal quality, 0 to 1. */
  quality: number
  /** The last seconds of the filtered pulse wave, about -1 to 1, oldest first. */
  wave: number[]
  /** Seconds of steady signal so far. */
  seconds: number
}

export const STARTING: PulseReading = { phase: 'loading', message: 'Starting the camera', bpm: null, steady: false, quality: 0, wave: [], seconds: 0 }

const WIDTH = 160
const HEIGHT = 120
const FRAME_MS = 1000 / 30
const PUBLISH_MS = 150
const KEEP_MS = (RPPG.spectrumWindowS + 2) * 1000
/** A pause longer than this restarts the signal: interpolating across it would invent data. */
const MAX_GAP_MS = 1000
const LOST_FACE_MS = 800

async function createTracker(): Promise<FaceTask> {
  const { FilesetResolver, FaceLandmarker } = await import(/* @vite-ignore */ `${TASKS_PACKAGE}/vision_bundle.mjs`)
  const files = await FilesetResolver.forVisionTasks(`${TASKS_PACKAGE}/wasm`)
  return FaceLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: FACE_MODEL, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numFaces: 1,
  })
}

function explain(cause: unknown): string {
  const name = cause instanceof DOMException ? cause.name : cause instanceof Error ? cause.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'The camera is blocked. Allow it for this page, then try again.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device.'
  if (name === 'NotReadableError') return 'The camera is busy in another app. Close it there, then try again.'
  return 'The camera stopped. Try again.'
}

/** Opens the camera into `video` and reports the reading about seven times a second. Returns stop(). */
export function startPulseSession(video: HTMLVideoElement, update: (reading: PulseReading) => void): () => void {
  let stopped = false
  let stream: MediaStream | undefined
  let tracker: FaceTask | undefined
  let raf = 0
  let samples: RgbSample[] = []
  const smoother = new BpmSmoother(5)
  let lastVideoTime = -1
  let lastDetect = -Infinity
  let lastPublish = -Infinity
  let lastPoints: FacePoint[] | null = null
  let faceMissingSince: number | null = null
  let movedAt = -Infinity
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  function emit(reading: Partial<PulseReading> & Pick<PulseReading, 'phase' | 'message'>) {
    if (!stopped) update({ ...STARTING, ...reading })
  }

  function stop() {
    if (stopped) return
    stopped = true
    cancelAnimationFrame(raf)
    stream?.getTracks().forEach((track) => track.stop())
    try {
      tracker?.close()
    } catch {
      // Already closed.
    }
    video.pause()
    video.srcObject = null
  }

  function restart() {
    samples = []
    smoother.reset()
  }

  function analyse(now: number) {
    lastDetect = now
    const points = tracker!.detectForVideo(video, now).faceLandmarks[0]
    if (!points) {
      faceMissingSince ??= now
      if (now - faceMissingSince > LOST_FACE_MS) {
        lastPoints = null
        restart()
      }
      return
    }
    faceMissingSince = null
    const previous = lastPoints
    lastPoints = points
    if (previous && headMotion(previous, points) > PULSE_MOTION_LIMIT) {
      movedAt = now
      return
    }
    ctx!.drawImage(video, 0, 0, WIDTH, HEIGHT)
    const skin = averageSkin(ctx!.getImageData(0, 0, WIDTH, HEIGHT).data, WIDTH, HEIGHT, Object.values(regionPolygons(points, WIDTH, HEIGHT)))
    if (!skin) return
    const last = samples.at(-1)
    if (last && now - last.t > MAX_GAP_MS) restart()
    samples.push({ t: now, r: skin.r, g: skin.g, b: skin.b })
    const cutoff = now - KEEP_MS
    let drop = 0
    while (drop < samples.length && samples[drop].t < cutoff) drop++
    if (drop) samples.splice(0, drop)
  }

  function publish(now: number) {
    if (!lastPoints) {
      emit({ phase: 'searching', message: 'Bring your face into the picture, in even light' })
      return
    }
    if (now - movedAt < 1500) {
      smoother.reset()
      emit({ phase: 'still', message: 'Hold still. Movement hides the pulse.' })
      return
    }
    const first = samples[0]
    const last = samples.at(-1)
    const fresh = last && now - last.t <= MAX_GAP_MS && faceMissingSince === null
    const seconds = fresh && first ? (last.t - first.t) / 1000 : 0
    const e = seconds >= 3 ? estimate(samples) : null
    // Live: show the estimate as soon as there is one, smoothed so it does not flicker.
    const live = e !== null && e.bpm !== null && e.bpm >= 40 && e.bpm <= 180 ? smoother.push(e.bpm) : smoother.value()
    const steady = seconds >= RPPG.warmupSeconds && e !== null && e.bpm !== null && e.quality >= RPPG.qualityThreshold
    emit({
      phase: seconds >= RPPG.warmupSeconds ? 'measuring' : 'warming',
      message: 'Reading your pulse. Hold still.',
      bpm: live,
      steady,
      quality: e?.quality ?? 0,
      wave: e?.wave ?? [],
      seconds,
    })
  }

  async function open() {
    emit({ phase: 'loading', message: 'Starting the camera' })
    try {
      if (!navigator.mediaDevices?.getUserMedia || !ctx) throw new Error('Camera unavailable')
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' },
      })
      if (stopped) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      video.srcObject = stream
      await video.play()
      if (stopped) return
      const model = await createTracker()
      if (stopped) {
        model.close()
        return
      }
      tracker = model
      emit({ phase: 'searching', message: 'Bring your face into the picture, in even light' })
      const tick = (now: number) => {
        if (stopped) return
        try {
          if (video.readyState >= 2 && video.currentTime !== lastVideoTime && now - lastDetect >= FRAME_MS - 4) {
            lastVideoTime = video.currentTime
            analyse(now)
          }
          if (now - lastPublish >= PUBLISH_MS) {
            lastPublish = now
            publish(now)
          }
        } catch (cause) {
          emit({ phase: 'error', message: explain(cause) })
          stop()
          return
        }
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    } catch (cause) {
      if (!stopped) {
        emit({ phase: 'error', message: explain(cause) })
        stop()
      }
    }
  }

  void open()
  return stop
}
