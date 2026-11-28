// The room through a cataract: the webcam (or a drawn room) under the filters of cataract.ts, and an
// "After surgery" switch that clears them. The camera image never leaves the browser.

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Button, Card, Chip, cx, Label } from '../../ui'
import { look, type Look } from './cataract'
import { SampleRoom } from './SampleRoom'

type Source = 'sample' | 'starting' | 'camera'

const CONSTRAINTS: MediaStreamConstraints = {
  video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
  audio: false,
}

function cameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'The camera is blocked. Allow it from the address bar, or keep the drawn room.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera found. Here is a drawn room.'
  if (name === 'NotReadableError') return 'Another app is using the camera. Close it and try again.'
  return "The camera didn't start. Here is a drawn room."
}

export function CataractSimulator() {
  const [source, setSource] = useState<Source>('sample')
  const [problem, setProblem] = useState<string | null>(null)
  const [afterSurgery, setAfterSurgery] = useState(false)
  const stream = useRef<MediaStream | null>(null)
  const alive = useRef(true)
  const baseVideo = useRef<HTMLVideoElement>(null)
  const bloomVideo = useRef<HTMLVideoElement>(null)
  // `?fps` in the address shows the frame rate, to check the demo laptop.
  const showFps = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('fps')
  const fps = useFrameRate(baseVideo, showFps && source === 'camera')

  const stopCamera = () => {
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
  }

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      stopCamera()
    }
  }, [])

  // Both layers show the same stream.
  useEffect(() => {
    if (source !== 'camera') return
    for (const el of [baseVideo.current, bloomVideo.current]) {
      if (!el || !stream.current || el.srcObject === stream.current) continue
      el.srcObject = stream.current
      void el.play().catch(() => {
        // A muted video may autoplay; a failure only means the element went away.
      })
    }
  }, [source])

  async function startCamera() {
    setProblem(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setProblem('The camera only works on a secure page (https). Here is a drawn room.')
      return
    }
    setSource('starting')
    try {
      const s = await navigator.mediaDevices.getUserMedia(CONSTRAINTS)
      if (!alive.current) {
        s.getTracks().forEach((t) => t.stop())
        return
      }
      stopCamera()
      stream.current = s
      s.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (stream.current !== s) return
        stopCamera()
        setSource('sample')
      })
      setSource('camera')
    } catch (error) {
      if (!alive.current) return
      setProblem(cameraError(error))
      setSource('sample')
    }
  }

  function showSample() {
    stopCamera()
    setSource('sample')
  }

  return (
    <Card className="flex flex-col gap-6">
      <Label className="text-ink">Through a cataract</Label>
      <h3 className="text-3xl leading-tight font-medium tracking-[-0.03em] text-balance">
        See what a cataract does to a room.
      </h3>
      {/* Lee, JAMA Internal Medicine 2022 (docs/FACTS.md, section 3). */}
      <p className="text-lg leading-relaxed font-light text-muted">
        In people with cataract, surgery is associated with a 29&nbsp;% lower risk of dementia (Lee, JAMA Internal
        Medicine 2022).
      </p>

      <Layers look={look(afterSurgery)} mirrored={source === 'camera'}>
        {(role) =>
          source === 'camera' ? (
            <video
              ref={role === 'base' ? baseVideo : bloomVideo}
              autoPlay
              muted
              playsInline
              className="block h-full w-full object-cover"
            />
          ) : (
            <SampleRoom />
          )
        }
      </Layers>

      <button
        type="button"
        role="switch"
        aria-checked={afterSurgery}
        onClick={() => setAfterSurgery((a) => !a)}
        className="flex h-13 items-center justify-between gap-4 rounded-full border border-line bg-pill pr-2 pl-6 text-base transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
      >
        After surgery
        <span
          aria-hidden="true"
          className={cx('relative h-9 w-16 shrink-0 rounded-full transition-colors', afterSurgery ? 'bg-ink' : 'bg-line')}
        >
          <span
            className={cx(
              'absolute top-1 left-1 size-7 rounded-full bg-white transition-transform',
              afterSurgery && 'translate-x-7',
            )}
          />
        </span>
      </button>

      {problem && <p className="text-[15px] leading-relaxed font-light text-lever-orange">{problem}</p>}

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        {source === 'camera' ? (
          <Button variant="secondary" onClick={showSample}>
            Turn off the camera
          </Button>
        ) : (
          <Button variant="secondary" onClick={startCamera} disabled={source === 'starting'}>
            {source === 'starting' ? 'Starting the camera' : 'Use the camera'}
          </Button>
        )}
        <span className="text-sm font-light text-muted" aria-live="polite">
          {source === 'camera'
            ? 'Your room, live. The image stays on this device.'
            : 'A drawn room. The camera shows your own room, and the image stays on this device.'}
          {fps !== null && <span className="ml-2 font-mono tabular-nums">{fps} fps</span>}
        </span>
      </div>

      <p className="text-sm font-light text-muted">
        An illustration of common cataract signs: blur, faded and yellowed colours, glare around lights.
      </p>
    </Card>
  )
}

/**
 * The picture, its bloom copy and the veil, stacked. Each layer is drawn a little larger than the
 * frame, so that the blur never shows a soft edge.
 */
function Layers({
  look,
  mirrored,
  children,
}: {
  look: Look
  mirrored: boolean
  children: (role: 'base' | 'bloom') => ReactNode
}) {
  const flip = mirrored ? -1 : 1
  return (
    <div className="relative isolate aspect-[4/3] overflow-hidden rounded-[16px] bg-ink">
      <div
        className="absolute inset-0 transition-[filter] duration-700 ease-out"
        style={{ filter: look.base, transform: `scale(${1.04 * flip}, 1.04)` }}
      >
        {children('base')}
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 mix-blend-screen transition-[filter,opacity] duration-700 ease-out"
        style={{ filter: look.bloom, opacity: look.bloomOpacity, transform: `scale(${1.12 * flip}, 1.12)` }}
      >
        {children('bloom')}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out"
        style={{
          opacity: look.veilOpacity,
          background:
            'radial-gradient(ellipse at 50% 40%, rgb(255 250 235 / 0.75), rgb(255 238 200 / 0.45) 55%, rgb(150 110 50 / 0.35) 100%)',
        }}
      />
      <div className="absolute top-3 left-3">
        <Chip>{look.bloomOpacity > 0 ? 'With cataract' : 'After surgery'}</Chip>
      </div>
    </div>
  )
}

/** Frames shown per second by a video, measured once a second; null when off. */
function useFrameRate(video: RefObject<HTMLVideoElement | null>, on: boolean): number | null {
  const [fps, setFps] = useState<number | null>(null)
  useEffect(() => {
    const el = video.current
    if (!el || !on) {
      setFps(null)
      return
    }
    let frames = 0
    let since = performance.now()
    let stopped = false
    let handle = 0
    const perFrame = 'requestVideoFrameCallback' in el
    const tick = () => {
      if (stopped) return
      frames++
      const now = performance.now()
      if (now - since >= 1000) {
        setFps(Math.round((frames * 1000) / (now - since)))
        frames = 0
        since = now
      }
      handle = perFrame ? el.requestVideoFrameCallback(tick) : requestAnimationFrame(tick)
    }
    handle = perFrame ? el.requestVideoFrameCallback(tick) : requestAnimationFrame(tick)
    return () => {
      stopped = true
      if (perFrame) el.cancelVideoFrameCallback(handle)
      else cancelAnimationFrame(handle)
    }
  }, [video, on])
  return fps
}
