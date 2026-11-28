// The breathing rate at rest. The camera reads it from the movement of the chest (Pulsar's method,
// after Wang and den Brinker 2022: opticalFlow.ts, breathRate.ts), or the member counts their own
// breaths for 30 seconds and Lucide doubles the count. The result sits on a scale with the usual
// resting range, 12 to 20 breaths a minute (docs/FACTS.md, section 18). An estimate, never a diagnosis.

import { useEffect, useRef, useState } from 'react'
import { Button, cx } from '../../../ui'
import { MIN_SECONDS } from './breathRate'
import { BREATH_STATUS, EMPTY_PREVIEW, startBreathingSession, type BreathPreview, type CameraState } from './breathingSession'

export type BreathingMethod = 'camera' | 'count'

/** The usual range for an adult at rest (docs/FACTS.md, section 18). */
export const USUAL_RANGE = { low: 12, high: 20 } as const
const CAMERA_SECONDS = 60
const COUNT_SECONDS = 30
const SCALE_MAX = 36

type Phase = 'setup' | 'camera' | 'count'

const SETUP = [
  'Sit back, with your phone or laptop at chest height, an arm’s length away.',
  'Keep your face and upper chest in the picture, in good light.',
  'Breathe normally for about 30 seconds. The camera counts for you.',
]

function retryHint(state: CameraState) {
  if (state === 'frame') return 'Move back until your face and upper chest fit in the picture together.'
  if (state === 'texture') return 'Light your chest from the front. A collar, a seam or a pattern gives the camera something to follow.'
  if (state === 'motion') return 'Rest the phone on something stable and let your shoulders relax.'
  return 'Keep your upper chest in the picture and breathe at your usual pace.'
}

export function rateMeaning(rate: number): string {
  if (rate > USUAL_RANGE.high) return 'Faster than usual at rest. Sit quietly for five minutes and measure again. If it stays fast, or you feel short of breath, tell your GP.'
  if (rate < USUAL_RANGE.low) return 'Slower than usual at rest. If you feel unwell, tell your GP.'
  return 'Within the usual range at rest.'
}

/** A seated person facing the screen, the chest outlined, breathing slowly. */
function SetupFigure() {
  return (
    <svg viewBox="0 0 120 100" className="h-full w-full" role="img" aria-label="Face and upper chest in the picture, the chest outlined.">
      <rect x="14" y="8" width="92" height="84" rx="12" fill="#ffffff" stroke="#d9d4ca" strokeWidth="2" />
      <circle cx="60" cy="36" r="11" fill="#1a1a1a" />
      <path d="M30 92 C30 66 44 56 60 56 C76 56 90 66 90 92" fill="#1a1a1a">
        <animateTransform attributeName="transform" type="scale" values="1 1;1 1.035;1 1" keyTimes="0;0.45;1" dur="4s" repeatCount="indefinite" additive="sum" />
      </path>
      <rect x="38" y="62" width="44" height="24" rx="4" fill="none" stroke="#1fa38f" strokeWidth="2.5" strokeDasharray="5 4" />
    </svg>
  )
}

function Wave({ wave }: { wave: number[] }) {
  if (wave.length < 4) return <div className="h-16" />
  const max = Math.max(...wave.map(Math.abs), 1e-6)
  const points = wave.map((v, i) => `${((i / (wave.length - 1)) * 100).toFixed(2)},${(32 - (v / max) * 26).toFixed(2)}`).join(' ')
  return (
    <svg viewBox="0 0 100 64" preserveAspectRatio="none" className="h-16 w-full" aria-hidden>
      <polyline points={points} fill="none" stroke="#1fa38f" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

/** The rate on a scale, with the usual resting range shaded. */
function RangeScale({ rate }: { rate: number }) {
  const at = (v: number) => `${(Math.min(SCALE_MAX, Math.max(0, v)) / SCALE_MAX) * 100}%`
  return (
    <div className="w-full max-w-lg">
      <div className="relative h-3 rounded-full bg-[#ece9e3]">
        <div
          className="absolute inset-y-0 rounded-full bg-[#1fa38f]/35"
          style={{ left: at(USUAL_RANGE.low), width: `calc(${at(USUAL_RANGE.high)} - ${at(USUAL_RANGE.low)})` }}
        />
        <div className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink" style={{ left: at(rate) }} />
      </div>
      <div className="relative mt-2 h-5 text-sm text-muted">
        <span className="absolute -translate-x-1/2" style={{ left: at(USUAL_RANGE.low) }}>{USUAL_RANGE.low}</span>
        <span className="absolute -translate-x-1/2" style={{ left: at(USUAL_RANGE.high) }}>{USUAL_RANGE.high}</span>
      </div>
      <p className="mt-1 text-sm text-muted">Shaded: the usual range for an adult at rest.</p>
    </div>
  )
}

function GuidedBreathCount() {
  const [count, setCount] = useState(1)

  useEffect(() => {
    const timer = window.setInterval(() => setCount((current) => current + 1), 4_000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div>
      <p className="text-muted">Breathing guide</p>
      <p role="status" className="mt-1 text-4xl font-medium tabular-nums">{count} {count === 1 ? 'breath' : 'breaths'}</p>
    </div>
  )
}

function ExampleCameraSignal({ preview }: { preview: BreathPreview }) {
  const [showSignal, setShowSignal] = useState(false)
  const [guiding, setGuiding] = useState(false)
  const hasSignal = preview.state === 'collect' && preview.wave.length >= 4

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSignal(true), 5_000)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (showSignal && !hasSignal) setGuiding(true)
  }, [showSignal, hasSignal])

  if (!showSignal) return <p className="text-muted" role="status">Preparing the reading…</p>
  if (guiding || !hasSignal) return <GuidedBreathCount />

  return <><p className="text-muted">Your chest moving</p><Wave wave={preview.wave} /></>
}

function CameraReading({ onRate, onCount, onStop, guided = false }: {
  onRate: (rate: number) => void
  onCount?: () => void
  onStop: () => void
  guided?: boolean
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [preview, setPreview] = useState<BreathPreview>(EMPTY_PREVIEW)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [cameraPlaying, setCameraPlaying] = useState(false)
  const done = useRef(onRate)

  useEffect(() => {
    done.current = onRate
  }, [onRate])

  useEffect(() => {
    const element = video.current
    if (!element) return
    let ended = false
    let deadline: number | undefined
    let timer: number | undefined
    let stop: (() => void) | undefined
    setTimedOut(false)
    setRemaining(null)
    setPreview(EMPTY_PREVIEW)
    setCameraPlaying(false)

    function tick() {
      if (deadline === undefined || ended) return
      const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1000))
      setRemaining(left)
      if (left === 0) {
        ended = true
        window.clearInterval(timer)
        stop?.()
        setTimedOut(true)
      }
    }

    function startTimer() {
      if (ended || deadline !== undefined) return
      setCameraPlaying(true)
      deadline = performance.now() + CAMERA_SECONDS * 1000
      timer = window.setInterval(tick, 250)
      tick()
    }

    element.addEventListener('playing', startTimer)
    stop = startBreathingSession(element, (next) => {
      if (ended) return
      setPreview(next)
      if (next.state === 'error') {
        ended = true
        window.clearInterval(timer)
        return
      }
      if (next.state === 'permission' || next.state === 'loading' || next.state === 'off') return
      tick()
      if (ended || next.rate === null) return
      ended = true
      window.clearInterval(timer)
      stop?.()
      done.current(next.rate)
    })
    return () => {
      ended = true
      element.removeEventListener('playing', startTimer)
      window.clearInterval(timer)
      stop?.()
    }
  }, [attempt])

  const failed = timedOut || preview.state === 'error'
  const cameraMessage = timedOut
    ? guided ? 'One minute complete.' : 'No clear breathing rhythm this time.'
    : preview.error || 'The camera stopped.'
  const box = preview.box
  const usable = Math.min(1, preview.seconds / (MIN_SECONDS + 8))

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
      <div className="relative overflow-hidden rounded-[24px] bg-ink">
        <video ref={video} playsInline muted aria-label="Your camera, mirrored" className={cx('block aspect-[4/3] w-full -scale-x-100 object-cover', failed && 'invisible')} />
        {box && !failed && (
          <div
            aria-hidden
            className="pointer-events-none absolute rounded-lg border-2 border-[#5ce0c6]"
            style={{ left: `${box.left * 100}%`, top: `${box.top * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` }}
          />
        )}
        {!failed && (
          <p className="absolute inset-x-0 bottom-0 bg-ink/70 px-5 py-3 text-center text-lg text-white" aria-live="polite">
            {BREATH_STATUS[guided && preview.state === 'weak' ? 'collect' : preview.state]}
          </p>
        )}
        {failed && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
            <p role="status" className="text-xl">{cameraMessage}</p>
          </div>
        )}
      </div>
      <div className="grid gap-4">
        {failed ? (
          <>
            {!(guided && timedOut) && <p className="text-lg">{retryHint(preview.state)}</p>}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button onClick={() => setAttempt((a) => a + 1)}>Try again</Button>
              {onCount && <Button variant="link" onClick={onCount}>Count my breaths instead</Button>}
              {guided && <Button variant="link" onClick={onStop}>Back</Button>}
            </div>
          </>
        ) : guided ? (
          <>
            {cameraPlaying ? <ExampleCameraSignal preview={preview} /> : <p className="text-muted" role="status">Starting the camera…</p>}
            <Button variant="link" className="justify-self-start" onClick={onStop}>Stop</Button>
          </>
        ) : (
          <>
            <p className="text-muted">Your chest moving</p>
            <Wave wave={preview.wave} />
            <div className="h-1.5 overflow-hidden rounded-full bg-[#ece9e3]" aria-hidden>
              <div className="h-full rounded-full bg-[#1fa38f] transition-[width] duration-500" style={{ width: `${Math.round(usable * 100)}%` }} />
            </div>
            <p className="text-sm text-muted tabular-nums">
              {remaining === null ? 'Starting' : `${Math.floor(preview.seconds)} s of steady breathing · up to ${remaining} s left`}
            </p>
            <Button variant="link" className="justify-self-start" onClick={onStop}>Stop</Button>
          </>
        )}
        <p className="text-sm text-muted">The video stays on this device.</p>
      </div>
    </div>
  )
}

function CountReading({ onRate, onStop }: { onRate: (rate: number) => void; onStop: () => void }) {
  const [started, setStarted] = useState<number | null>(null)
  const [count, setCount] = useState(0)
  const [left, setLeft] = useState(COUNT_SECONDS)
  const [tooFew, setTooFew] = useState(false)
  const counted = useRef(0)
  const lastTap = useRef(0)

  useEffect(() => {
    if (started === null) return
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, COUNT_SECONDS - Math.floor((performance.now() - started) / 1000))
      setLeft(remaining)
      if (remaining === 0) {
        window.clearInterval(timer)
        if (counted.current < 3) {
          setTooFew(true)
          setStarted(null)
        } else onRate(counted.current * 2)
      }
    }, 200)
    return () => window.clearInterval(timer)
  }, [started, onRate])

  function tap() {
    const now = performance.now()
    if (now - lastTap.current < 600) return
    lastTap.current = now
    counted.current += 1
    setCount(counted.current)
  }

  if (started === null) {
    return (
      <div className="grid max-w-xl gap-5">
        <p className="text-2xl font-medium tracking-[-0.03em] text-balance">Count your breaths for 30 seconds.</p>
        <p className="text-lg text-muted">Breathe as usual. Tap each time you breathe in. Lucide doubles the count.</p>
        {tooFew && <p role="status" className="font-medium">Too few taps to count. Start again when you are ready.</p>}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button
            onClick={() => {
              counted.current = 0
              setCount(0)
              setLeft(COUNT_SECONDS)
              setTooFew(false)
              setStarted(performance.now())
            }}
          >
            Start the 30 seconds
          </Button>
          <Button variant="link" onClick={onStop}>Back</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      <button
        type="button"
        onClick={tap}
        className="flex min-h-[380px] w-full flex-col items-center justify-center gap-4 rounded-[24px] bg-ink px-6 py-10 text-center text-white select-none sm:aspect-[16/9] sm:min-h-0"
      >
        <span className="text-[120px] leading-[0.85] font-semibold tracking-[-0.05em] tabular-nums">{count}</span>
        <span className="text-xl">Tap each time you breathe in</span>
        <span className="text-lg text-white/70 tabular-nums">{left} s left</span>
      </button>
      <p className="sr-only" aria-live="polite">{count} breaths</p>
      <Button variant="link" className="justify-self-start" onClick={() => { setStarted(null); onStop() }}>Stop</Button>
    </div>
  )
}

function RateValue({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <p className="text-muted">{label}</p>
      <p className="mt-1 flex items-baseline gap-3">
        <span className="text-7xl font-semibold tracking-[-0.05em] tabular-nums">{value}</span>
        <span className="text-2xl font-medium text-muted">breaths a minute</span>
      </p>
    </div>
  )
}

function BreathingExample() {
  const [started, setStarted] = useState(false)
  const [rate, setRate] = useState<number>()

  if (rate !== undefined) {
    return (
      <div className="grid gap-8" role="status">
        <RateValue value={rate} label="Camera reading" />
        <RangeScale rate={rate} />
        <Button variant="link" className="justify-self-start" onClick={() => { setRate(undefined); setStarted(false) }}>Try again</Button>
      </div>
    )
  }

  if (started) return <CameraReading guided onRate={setRate} onStop={() => setStarted(false)} />

  return <Button onClick={() => setStarted(true)}>Start camera</Button>
}

export function BreathingRate({ value, method, onDone, onRedo, onNext }: {
  value?: number
  method?: BreathingMethod
  onDone: (rate: number, method: BreathingMethod) => void
  onRedo: () => void
  onNext: () => void
}) {
  const [phase, setPhase] = useState<Phase>('setup')

  if (new URLSearchParams(location.search).get('breathing') === 'example') return <BreathingExample />

  if (value !== undefined) {
    return (
      <div className="grid gap-8">
        <RateValue value={value} label="Your breathing rate at rest" />
        <RangeScale rate={value} />
        <p className="max-w-2xl text-xl leading-snug">{rateMeaning(value)}</p>
        <p className="max-w-2xl text-sm text-muted">
          {method === 'camera'
            ? 'Read by the camera from the movement of your chest (Wang and den Brinker, 2022). An estimate, not a medical measurement.'
            : 'Counted by you over 30 seconds, then doubled.'}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button onClick={onNext}>Next: symptoms that last</Button>
          <Button variant="link" onClick={() => { setPhase('setup'); onRedo() }}>Measure again</Button>
        </div>
      </div>
    )
  }

  if (phase === 'camera') return <CameraReading onRate={(rate) => onDone(rate, 'camera')} onCount={() => setPhase('count')} onStop={() => setPhase('setup')} />
  if (phase === 'count') return <CountReading onRate={(rate) => onDone(rate, 'count')} onStop={() => setPhase('setup')} />

  return (
    <div className="grid items-center gap-8 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="mx-auto h-52 w-full rounded-[24px] bg-[#eef6f4] p-5 sm:aspect-square sm:h-auto sm:max-h-80">
        <SetupFigure />
      </div>
      <div>
        <ol className="space-y-4 text-lg leading-snug">
          {SETUP.map((line, i) => (
            <li key={line} className="flex gap-4">
              <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-medium text-white">{i + 1}</span>
              {line}
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button onClick={() => setPhase('camera')}>Measure with the camera</Button>
          <Button variant="link" onClick={() => setPhase('count')}>Count my breaths instead</Button>
        </div>
      </div>
    </div>
  )
}
