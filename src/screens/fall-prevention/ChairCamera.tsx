import { useEffect, useRef, useState } from 'react'
import { Button } from '../../ui'
import { chairPosture, POSE_SIDES, startChairTrial, trackChairTrial, type ChairTrial, type Landmark, type Posture } from './chairPose'

const TASKS_PACKAGE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'
interface PoseTask {
  detectForVideo(video: HTMLVideoElement, time: number): { landmarks: Landmark[][]; worldLandmarks: Landmark[][] }
  close(): void
}

function drawPose(canvas: HTMLCanvasElement, video: HTMLVideoElement, points: Landmark[]) {
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.lineWidth = Math.max(2, canvas.width / 160)
  ctx.strokeStyle = '#99f6e4'
  for (const side of POSE_SIDES) {
    for (let i = 1; i < side.length; i++) {
      const a = points[side[i - 1]]
      const b = points[side[i]]
      if (!a || !b || (a.visibility ?? 0) < 0.65 || (b.visibility ?? 0) < 0.65) continue
      ctx.beginPath()
      ctx.moveTo(a.x * canvas.width, a.y * canvas.height)
      ctx.lineTo(b.x * canvas.width, b.y * canvas.height)
      ctx.stroke()
    }
  }
}

export interface ChairCameraResult {
  seconds: number
  splits: number[]
}

export function ChairCamera({ helperPresent, onResult }: {
  helperPresent: boolean
  onResult: (result: ChairCameraResult) => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const cleanup = useRef<() => void>(() => {})
  const trial = useRef<ChairTrial | undefined>(undefined)
  const stableSeatAt = useRef<number | undefined>(undefined)
  const finish = useRef(onResult)
  const [status, setStatus] = useState<'closed' | 'loading' | 'preview'>('closed')
  const [posture, setPosture] = useState<Posture>('unseen')
  const [ready, setReady] = useState(false)
  const [running, setRunning] = useState(false)
  const [marks, setMarks] = useState<number[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => { finish.current = onResult }, [onResult])
  useEffect(() => () => cleanup.current(), [])
  useEffect(() => {
    if (helperPresent || !trial.current) return
    trial.current = undefined
    setRunning(false)
    setMessage('Test stopped. Have a helper beside you before restarting.')
  }, [helperPresent])

  function closeCamera() {
    trial.current = undefined
    stableSeatAt.current = undefined
    cleanup.current()
    setPosture('unseen')
    setRunning(false)
    setReady(false)
    setStatus('closed')
  }

  async function openCamera() {
    if (status !== 'closed' || !video.current || !canvas.current) return
    const videoElement = video.current
    const overlay = canvas.current
    let stopped = false
    let stream: MediaStream | undefined
    let task: PoseTask | undefined
    let raf = 0
    cleanup.current = () => {
      stopped = true
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((track) => track.stop())
      task?.close()
      videoElement.srcObject = null
      cleanup.current = () => {}
    }
    setStatus('loading')
    setMessage('')
    setMarks([])
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error('Camera unavailable')
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      })
      if (stopped) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      videoElement.srcObject = stream
      await videoElement.play()
      if (stopped) return
      const { FilesetResolver, PoseLandmarker } = await import(/* @vite-ignore */ `${TASKS_PACKAGE}/vision_bundle.mjs`)
      const files = await FilesetResolver.forVisionTasks(`${TASKS_PACKAGE}/wasm`)
      if (stopped) return
      task = await PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' },
        runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.6,
      })
      if (stopped) {
        task?.close()
        return
      }
      setStatus('preview')
      let lastTime = -1
      let lastFrameAt = -Infinity
      const loop = (now: number) => {
        if (stopped || !task) return
        if (videoElement.readyState >= 2 && videoElement.currentTime !== lastTime && now - lastFrameAt >= 65) {
          lastTime = videoElement.currentTime
          lastFrameAt = now
          try {
            const result = task.detectForVideo(videoElement, now)
            const image = result.landmarks[0] ?? []
            const detected = chairPosture(image, result.worldLandmarks[0] ?? [])
            setPosture(detected)
            stableSeatAt.current = detected === 'seated' ? (stableSeatAt.current ?? now) : undefined
            setReady(stableSeatAt.current !== undefined && now - stableSeatAt.current >= 400)
            drawPose(overlay, videoElement, image)
            if (trial.current) {
              const updated = trackChairTrial(trial.current, detected, now)
              trial.current = updated
              setMarks(updated.marks)
              if (updated.error) {
                trial.current = undefined
                setRunning(false)
                setMessage('This attempt could not be timed. Sit down safely and try again, or use the stopwatch with your helper.')
              } else if (updated.marks.length === 5) {
                finish.current({ seconds: updated.marks[4] / 1000, splits: updated.marks.map((mark) => mark / 1000) })
                setMessage('Five chair rises recorded.')
                closeCamera()
                return
              }
            }
          } catch {
            closeCamera()
            setMessage('The camera tracking stopped. Try again or use the stopwatch with your helper.')
            return
          }
        } else if (trial.current && now - lastFrameAt > 1000) {
          trial.current = undefined
          setReady(false)
          setRunning(false)
          setMessage('The camera feed paused. Sit down safely before starting again.')
        }
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    } catch {
      if (!stopped) {
        closeCamera()
        setMessage('Could not open camera tracking. Check your camera permissions or use the stopwatch with your helper.')
      }
    }
  }

  function start() {
    if (!ready || !helperPresent) return
    trial.current = startChairTrial(performance.now())
    setMarks([])
    setMessage('')
    setRunning(true)
  }

  return (
    <div className="w-full space-y-3">
      <p>Place the camera side-on. Keep your shoulder, hip, knee and foot visible. The camera stays on this device.</p>
      <div className="relative overflow-hidden rounded-xl bg-ink" hidden={status === 'closed'}>
        <video ref={video} muted playsInline className="block min-h-28 w-full" aria-label="Live camera preview" />
        <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      </div>
      {status === 'closed' && <Button onClick={() => void openCamera()}>Enable camera</Button>}
      {status === 'loading' && <p role="status">Loading movement tracking…</p>}
      {status === 'preview' && (
        <>
          <p role="status">{running ? `${marks.length} of 5 rises · Go` :
            ready ? 'Seated position detected. Ready to start.' :
            posture === 'unseen' ? 'Keep your whole side visible to the camera.' : 'Sit down and hold still briefly.'}</p>
          {!running && <Button disabled={!ready || !helperPresent} onClick={start}>Start camera timer</Button>}
        </>
      )}
      {status !== 'closed' && <Button variant="secondary" onClick={closeCamera}>{running ? 'Stop test and camera' : 'Turn off camera'}</Button>}
      {message && <p role="status">{message}</p>}
      {marks.length === 5 && (
        <p className="text-sm text-muted">Standing reached at {marks.map((mark) => (mark / 1000).toFixed(1) + ' s').join(' · ')}</p>
      )}
    </div>
  )
}
