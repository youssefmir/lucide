// The room through a cataract: the demo's camera moment. The webcam (or a drawn room) is shown twice,
// clear on the left of a line and through the filters of cataract.ts on its right. Drag the line to
// compare; "Remove the cataract" sweeps it across, like the surgery. Three stages, and full screen for
// the pitch. The camera image never leaves the browser.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { Button, Card, Label, cx } from '../../ui'
import { STAGES, easeInOut, lookFor, severityAt, type StageId } from './cataract'
import { SampleRoom } from './SampleRoom'

type Source = 'sample' | 'starting' | 'camera'
type Role = 'clear' | 'base' | 'bloom'

const CONSTRAINTS: MediaStreamConstraints = {
  video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
  audio: false,
}

const SWEEP_MS = 1400

function cameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'The camera is blocked. Allow it from the address bar, or keep the drawn room.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera found. Here is a drawn room.'
  if (name === 'NotReadableError') return 'Another app is using the camera. Close it and try again.'
  return "The camera didn't start. Here is a drawn room."
}

function reducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

export function CataractSimulator() {
  const [source, setSource] = useState<Source>('sample')
  const [problem, setProblem] = useState<string | null>(null)
  const [stage, setStage] = useState<StageId>('moderate')
  /** Where the line is, in % from the left: clear on its left, the cataract on its right. */
  const [split, setSplit] = useState(0)
  const [fullScreen, setFullScreen] = useState(false)

  const stream = useRef<MediaStream | null>(null)
  const alive = useRef(true)
  const frame = useRef<HTMLDivElement>(null)
  const videos = { clear: useRef<HTMLVideoElement>(null), base: useRef<HTMLVideoElement>(null), bloom: useRef<HTMLVideoElement>(null) }
  const splitNow = useRef(split)
  const sweep = useRef(0)
  const dragging = useRef(false)

  // `?fps` in the address shows the frame rate, to check the demo laptop.
  const showFps = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('fps')
  const fps = useFrameRate(videos.base, showFps && source === 'camera')

  const level = STAGES.find((s) => s.id === stage)?.level ?? 0.6
  const cataract = lookFor(severityAt(level))
  const operated = split >= 99.5

  useEffect(() => {
    splitNow.current = split
  }, [split])

  const stopCamera = () => {
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
  }

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      cancelAnimationFrame(sweep.current)
      stopCamera()
    }
  }, [])

  // The three layers show the same stream.
  useEffect(() => {
    if (source !== 'camera') return
    for (const ref of [videos.clear, videos.base, videos.bloom]) {
      const el = ref.current
      if (!el || !stream.current || el.srcObject === stream.current) continue
      el.srcObject = stream.current
      void el.play().catch(() => {
        // A muted video may autoplay; a failure only means the element went away.
      })
    }
  })

  useEffect(() => {
    const onChange = () => setFullScreen(document.fullscreenElement === frame.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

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

  /** Moves the line to `to`, slowly at both ends, as if the haze were lifted. */
  const sweepTo = useCallback((to: number) => {
    cancelAnimationFrame(sweep.current)
    const from = splitNow.current
    if (reducedMotion()) {
      setSplit(to)
      return
    }
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / SWEEP_MS)
      setSplit(from + (to - from) * easeInOut(t))
      if (t < 1) sweep.current = requestAnimationFrame(step)
    }
    sweep.current = requestAnimationFrame(step)
  }, [])

  function place(clientX: number) {
    const box = frame.current?.getBoundingClientRect()
    if (!box) return
    cancelAnimationFrame(sweep.current)
    setSplit(Math.min(100, Math.max(0, ((clientX - box.left) / box.width) * 100)))
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('[data-control]')) return
    dragging.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    place(e.clientX)
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, number> = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }
    if (!(e.key in moves)) return
    e.preventDefault()
    cancelAnimationFrame(sweep.current)
    setSplit((s) => Math.min(100, Math.max(0, s + moves[e.key])))
  }

  function toggleFullScreen() {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void frame.current?.requestFullscreen?.()
  }

  const flip = source === 'camera' ? -1 : 1
  const media = (role: Role): ReactNode =>
    source === 'camera' ? (
      <video ref={videos[role]} autoPlay muted playsInline className="block h-full w-full object-cover" />
    ) : (
      <SampleRoom />
    )

  return (
    <Card className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Label className="text-ink">Through a cataract</Label>
        <h3 className="text-3xl leading-tight font-medium tracking-[-0.03em] text-balance">
          See a room through a cataract.
        </h3>
        <p className="max-w-2xl text-lg leading-relaxed font-light text-muted">
          Drag the line to compare, then remove the cataract. In people with cataract, surgery is associated with a
          29&nbsp;% lower risk of dementia (Lee, JAMA Internal Medicine 2022).
        </p>
      </div>

      <div
        ref={frame}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => dragging.current && place(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        className={cx(
          'relative isolate cursor-ew-resize touch-none overflow-hidden bg-ink select-none',
          fullScreen ? 'h-full w-full' : 'aspect-video rounded-[16px]',
        )}
      >
        {/* Clear, under everything. */}
        <div className="absolute inset-0" style={{ transform: `scale(${1.04 * flip}, 1.04)` }}>
          {media('clear')}
        </div>

        {/* The cataract, on the right of the line. Each layer is drawn a little larger than the frame,
            so that the blur never shows a soft edge (see cataract.ts for the three layers). */}
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
          <div
            className="absolute inset-0 transition-[filter] duration-700 ease-out"
            style={{ filter: cataract.base, transform: `scale(${1.04 * flip}, 1.04)` }}
          >
            {media('base')}
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 mix-blend-screen transition-[filter,opacity] duration-700 ease-out"
            style={{ filter: cataract.bloom, opacity: cataract.bloomOpacity, transform: `scale(${1.12 * flip}, 1.12)` }}
          >
            {media('bloom')}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out"
            style={{
              opacity: cataract.veilOpacity,
              background:
                'radial-gradient(ellipse at 50% 40%, rgb(255 250 235 / 0.75), rgb(255 238 200 / 0.45) 55%, rgb(150 110 50 / 0.35) 100%)',
            }}
          />
        </div>

        {/* The line and its handle. */}
        <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white/90" style={{ left: `${split}%` }} />
        <div
          role="slider"
          tabIndex={0}
          aria-label="Compare a clear view with a cataract"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(split)}
          aria-valuetext={`${Math.round(split)} % clear`}
          onKeyDown={onKeyDown}
          className="absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink ring-1 ring-black/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          style={{ left: `${Math.min(97, Math.max(3, split))}%` }}
        >
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
            <path d="M7 5 2 10l5 5M13 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        {/* What each side shows. */}
        <span
          className={cx(
            'pointer-events-none absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1.5 font-mono text-[11px] tracking-wide uppercase transition-opacity',
            split > 14 ? 'opacity-100' : 'opacity-0',
          )}
        >
          {operated ? 'After surgery' : 'Clear'}
        </span>
        <span
          className={cx(
            'pointer-events-none absolute top-3 right-3 rounded-full bg-white/90 px-3 py-1.5 font-mono text-[11px] tracking-wide uppercase transition-opacity',
            split < 86 ? 'opacity-100' : 'opacity-0',
          )}
        >
          With a cataract
        </span>

        {/* The controls sit on the picture, so they still work in full screen. */}
        <div data-control className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <Button onClick={() => sweepTo(operated ? 0 : 100)}>
            {operated ? 'Show the cataract again' : 'Remove the cataract'}
          </Button>
          <button
            type="button"
            onClick={toggleFullScreen}
            aria-label={fullScreen ? 'Leave full screen' : 'Full screen'}
            className="grid size-11 place-items-center rounded-full bg-white/90 text-ink hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
              <path
                d={fullScreen ? 'M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5' : 'M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5'}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Label>How far it has gone</Label>
          <div role="radiogroup" aria-label="Cataract stage" className="flex rounded-full border border-line bg-pill p-1">
            {STAGES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={stage === s.id}
                onClick={() => setStage(s.id)}
                className={cx(
                  'rounded-full px-4 py-1.5 text-sm transition-colors',
                  stage === s.id ? 'bg-ink text-white' : 'text-muted hover:text-ink',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        {source === 'camera' ? (
          <Button variant="secondary" onClick={showSample}>
            Turn off the camera
          </Button>
        ) : (
          <Button variant="secondary" onClick={startCamera} disabled={source === 'starting'}>
            {source === 'starting' ? 'Starting the camera' : 'Use the camera'}
          </Button>
        )}
      </div>

      {problem && <p className="text-[15px] leading-relaxed font-light text-lever-orange">{problem}</p>}
      <p className="text-sm font-light text-muted" aria-live="polite">
        {source === 'camera'
          ? 'Your room, live. The image stays on this device.'
          : 'A drawn room for now. With the camera, you see your own room, and the image stays on this device.'}
        {fps !== null && <span className="ml-2 font-mono tabular-nums">{fps} fps</span>}
      </p>
    </Card>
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
