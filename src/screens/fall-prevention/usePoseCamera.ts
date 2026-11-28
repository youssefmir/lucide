// The camera and the pose tracker behind the chair test: MediaPipe Pose Landmarker (lite), run on
// this device. Each new frame gives a posture (chairPose.ts) to the test, which decides what to do
// with it. The video never leaves the browser.

import { useCallback, useEffect, useRef, useState } from 'react'
import { chairPosture, POSE_SIDES, type Landmark, type Posture } from './chairPose'

const TASKS_PACKAGE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'

interface PoseTask {
  detectForVideo(video: HTMLVideoElement, time: number): { landmarks: Landmark[][]; worldLandmarks: Landmark[][] }
  close(): void
}

export type CameraStatus = 'closed' | 'loading' | 'live' | 'failed'

/** How long the camera and the pose model may take to start. */
const LOAD_TIMEOUT_MS = 25_000

function drawPose(canvas: HTMLCanvasElement, video: HTMLVideoElement, points: Landmark[]) {
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.lineWidth = Math.max(3, canvas.width / 120)
  ctx.lineCap = 'round'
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

/** Opens the camera and calls `onFrame` with the posture of each new frame (about 15 a second). */
export function usePoseCamera(onFrame: (posture: Posture, now: number) => void) {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const cleanup = useRef<() => void>(() => {})
  const frame = useRef(onFrame)
  const [status, setStatus] = useState<CameraStatus>('closed')
  const [posture, setPosture] = useState<Posture>('unseen')

  useEffect(() => {
    frame.current = onFrame
  }, [onFrame])
  useEffect(() => () => cleanup.current(), [])

  const close = useCallback(() => {
    cleanup.current()
    setPosture('unseen')
    setStatus('closed')
  }, [])

  const open = useCallback(async () => {
    const videoElement = video.current
    const overlay = canvas.current
    if (!videoElement || !overlay) return
    cleanup.current()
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
    // A model that never arrives (offline, blocked CDN) must not leave the member waiting.
    let live = false
    const deadline = window.setTimeout(() => {
      if (stopped || live) return
      cleanup.current()
      setPosture('unseen')
      setStatus('failed')
    }, LOAD_TIMEOUT_MS)
    const clearDeadline = cleanup.current
    cleanup.current = () => {
      window.clearTimeout(deadline)
      clearDeadline()
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error('Camera unavailable')
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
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
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.6,
      })
      if (stopped) {
        task?.close()
        return
      }
      live = true
      window.clearTimeout(deadline)
      setStatus('live')
      let lastTime = -1
      let lastFrameAt = -Infinity
      const loop = (now: number) => {
        if (stopped || !task) return
        if (videoElement.readyState >= 2 && videoElement.currentTime !== lastTime && now - lastFrameAt >= 65) {
          lastTime = videoElement.currentTime
          lastFrameAt = now
          let image: Landmark[]
          let detected: Posture
          try {
            const result = task.detectForVideo(videoElement, now)
            image = result.landmarks[0] ?? []
            detected = chairPosture(image, result.worldLandmarks[0] ?? [])
          } catch {
            cleanup.current()
            setPosture('unseen')
            setStatus('failed')
            return
          }
          setPosture(detected)
          drawPose(overlay, videoElement, image)
          frame.current(detected, now)
        } else if (now - lastFrameAt > 1000) {
          // The feed paused: the test sees nobody, and stops if it was running.
          frame.current('unseen', now)
        }
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    } catch {
      if (!stopped) {
        cleanup.current()
        setPosture('unseen')
        setStatus('failed')
      }
    }
  }, [])

  return { video, canvas, status, posture, open, close }
}
