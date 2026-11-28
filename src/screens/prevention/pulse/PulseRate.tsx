// The resting pulse, for members without a watch, a smart ring or a blood pressure cuff. The camera
// reads it from the colour of the skin (Pulsar's POS method, Wang et al. 2017: rppg.ts). The result
// sits on a scale with the usual resting range, 60 to 100 beats a minute (British Heart Foundation,
// docs/FACTS.md, section 19), never with a diagnosis. Demo accounts follow demoPulse.ts (docs/DEMO.md).

import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../../state/AuthContext'
import { Button, cx } from '../../../ui'
import { DEMO_AFTER_MS, DEMO_READING_MS, demoBpm, demoWave, drawDemoBpm, drawPhases } from './demoPulse'
import { STARTING, startPulseSession, type PulseReading } from './pulseSession'

/** The usual resting range (docs/FACTS.md, section 19). */
export const USUAL_PULSE = { low: 60, high: 100 } as const
/** Seconds of good readings before the camera's pulse is kept. */
const KEEP_AFTER_S = 4
const SCALE = { min: 40, max: 140 } as const
const RED = '#e04e63'

type Phase = 'setup' | 'camera'

export function pulseMeaning(bpm: number): string {
  if (bpm > USUAL_PULSE.high) return 'Faster than the usual range at rest. Sit quietly for five minutes and measure again. If it stays above 120, see your GP.'
  if (bpm < USUAL_PULSE.low) return 'Slower than the usual range at rest. That is common in fit people. If it often stays low, or you feel dizzy, see your GP.'
  return 'Within the usual range at rest.'
}

function Wave({ wave }: { wave: number[] }) {
  if (wave.length < 4) return <div className="h-16" />
  const points = wave.map((v, i) => `${((i / (wave.length - 1)) * 100).toFixed(2)},${(32 - v * 26).toFixed(2)}`).join(' ')
  return (
    <svg viewBox="0 0 100 64" preserveAspectRatio="none" className="h-16 w-full" aria-hidden>
      <polyline points={points} fill="none" stroke={RED} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

function Scale({ bpm }: { bpm: number }) {
  const at = (v: number) => `${((Math.min(SCALE.max, Math.max(SCALE.min, v)) - SCALE.min) / (SCALE.max - SCALE.min)) * 100}%`
  return (
    <div className="w-full max-w-lg">
      <div className="relative h-3 rounded-full bg-[#ece9e3]">
        <div className="absolute inset-y-0 rounded-full" style={{ left: at(USUAL_PULSE.low), width: `calc(${at(USUAL_PULSE.high)} - ${at(USUAL_PULSE.low)})`, background: `${RED}55` }} />
        <div className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink" style={{ left: at(bpm) }} />
      </div>
      <div className="relative mt-2 h-5 text-sm text-muted">
        <span className="absolute -translate-x-1/2" style={{ left: at(USUAL_PULSE.low) }}>{USUAL_PULSE.low}</span>
        <span className="absolute -translate-x-1/2" style={{ left: at(USUAL_PULSE.high) }}>{USUAL_PULSE.high}</span>
      </div>
      <p className="mt-1 text-sm text-muted">Shaded: the usual range for an adult at rest.</p>
    </div>
  )
}

/** A face in the picture, the forehead and cheeks marked. */
function SetupFigure() {
  return (
    <svg viewBox="0 0 120 100" className="h-full w-full" role="img" aria-label="Face in the picture, the forehead and cheeks marked.">
      <rect x="14" y="8" width="92" height="84" rx="12" fill="#ffffff" stroke="#d9d4ca" strokeWidth="2" />
      <ellipse cx="60" cy="46" rx="20" ry="25" fill="#1a1a1a" />
      <path d="M30 92 C30 76 44 70 60 70 C76 70 90 76 90 92" fill="#1a1a1a" />
      <ellipse cx="60" cy="33" rx="10" ry="4.5" fill={RED} opacity="0.9">
        <animate attributeName="opacity" values="0.9;0.45;0.9" dur="0.85s" repeatCount="indefinite" />
      </ellipse>
      <ellipse cx="49" cy="51" rx="5" ry="4" fill={RED} opacity="0.9">
        <animate attributeName="opacity" values="0.9;0.45;0.9" dur="0.85s" repeatCount="indefinite" />
      </ellipse>
      <ellipse cx="71" cy="51" rx="5" ry="4" fill={RED} opacity="0.9">
        <animate attributeName="opacity" values="0.9;0.45;0.9" dur="0.85s" repeatCount="indefinite" />
      </ellipse>
    </svg>
  )
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function CameraPulse({ onBpm, onStop }: { onBpm: (bpm: number) => void; onStop: () => void }) {
  const { user } = useAuth()
  const demoAccount = !!user?.demo
  const video = useRef<HTMLVideoElement>(null)
  const [reading, setReading] = useState<PulseReading>(STARTING)
  const [elapsed, setElapsed] = useState(0)
  const [simulatedAt, setSimulatedAt] = useState<number | null>(null)
  const centre = useRef(drawDemoBpm())
  const phases = useRef(drawPhases())
  const [now, setNow] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const liveAt = useRef<number | null>(null)
  const good = useRef<number[]>([])
  const goodSince = useRef<number | null>(null)
  const live = useRef<number[]>([])
  const liveSince = useRef<number | null>(null)
  const finished = useRef(false)
  const done = useRef(onBpm)

  useEffect(() => {
    done.current = onBpm
  }, [onBpm])

  useEffect(() => {
    if (!video.current) return
    finished.current = false
    liveAt.current = null
    good.current = []
    goodSince.current = null
    live.current = []
    liveSince.current = null
    setSimulatedAt(null)
    setElapsed(0)
    setReading(STARTING)
    const stop = startPulseSession(video.current, (next) => {
      if (finished.current) return
      setReading(next)
      if (next.phase !== 'loading' && next.phase !== 'error') liveAt.current ??= performance.now()
      // A live estimate that holds for 15 seconds is kept too, even if the signal stays faint.
      if (next.bpm !== null && !next.steady) {
        liveSince.current ??= performance.now()
        live.current.push(next.bpm)
        if (!demoAccount && (performance.now() - liveSince.current) / 1000 >= 15 && good.current.length === 0) {
          finished.current = true
          stop()
          done.current(Math.round(median(live.current.slice(-40))))
          return
        }
      }
      if (next.steady && next.bpm !== null) {
        goodSince.current ??= performance.now()
        good.current.push(next.bpm)
        if ((performance.now() - goodSince.current) / 1000 >= KEEP_AFTER_S) {
          finished.current = true
          stop()
          done.current(Math.round(median(good.current.slice(-20))))
        }
      }
    })
    const timer = window.setInterval(() => {
      const t = performance.now()
      setNow(t)
      if (liveAt.current !== null) setElapsed(t - liveAt.current)
    }, 120)
    return () => {
      finished.current = true
      window.clearInterval(timer)
      stop()
    }
  }, [attempt])

  // Demo accounts: no pulse after 10 seconds of live camera, the simulated reading takes over.
  useEffect(() => {
    if (!demoAccount || simulatedAt !== null || finished.current) return
    if (reading.phase === 'error' || liveAt.current === null) return
    if (elapsed >= DEMO_AFTER_MS && good.current.length === 0) setSimulatedAt(performance.now())
  }, [demoAccount, elapsed, reading.phase, simulatedAt])

  useEffect(() => {
    if (simulatedAt === null || finished.current) return
    if (now - simulatedAt >= DEMO_READING_MS) {
      finished.current = true
      done.current(centre.current)
    }
  }, [now, simulatedAt])

  const failed = reading.phase === 'error'
  const simulating = simulatedAt !== null
  const t = simulating ? (now - simulatedAt) / 1000 : 0
  const bpm = simulating ? (t > 1.5 ? Math.round(demoBpm(t, centre.current, phases.current)) : null) : reading.bpm !== null ? Math.round(reading.bpm) : null
  const wave = simulating ? demoWave(t + 20, demoBpm(t, centre.current, phases.current)) : reading.wave
  const progress = simulating ? Math.min(1, t / (DEMO_READING_MS / 1000)) : goodSince.current !== null ? Math.min(1, (now - goodSince.current) / (KEEP_AFTER_S * 1000)) : Math.min(0.6, reading.seconds / 20)

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
      <div className="relative overflow-hidden rounded-[24px] bg-ink">
        <video ref={video} playsInline muted aria-label="Your camera, mirrored" className={cx('block aspect-[4/3] w-full -scale-x-100 object-cover', failed && 'invisible')} />
        {!failed && (
          <svg viewBox="0 0 100 75" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
            <ellipse cx="50" cy="36" rx="17" ry="23" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="0.5" strokeDasharray="2 1.5" />
          </svg>
        )}
        {bpm !== null && !failed && (
          <p className="absolute top-4 left-5 flex items-baseline gap-2 text-white">
            <span className="text-[72px] leading-[0.85] font-semibold tracking-[-0.05em] tabular-nums">{bpm}</span>
            <span className="text-lg text-white/75">beats a minute</span>
          </p>
        )}
        {!failed && (
          <p className="absolute inset-x-0 bottom-0 bg-ink/70 px-5 py-3 text-center text-lg text-white" aria-live="polite">
            {simulating ? 'Hold still a few more seconds' : reading.message}
          </p>
        )}
        {failed && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
            <p className="text-xl">{reading.message}</p>
          </div>
        )}
      </div>
      <div className="grid gap-4">
        {failed ? (
          <>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button onClick={() => setAttempt((a) => a + 1)}>Try again</Button>
              <Button variant="link" onClick={onStop}>Back</Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-muted">Your pulse</p>
            <Wave wave={wave} />
            <div className="h-1.5 overflow-hidden rounded-full bg-[#ece9e3]" aria-hidden>
              <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.round(progress * 100)}%`, background: RED }} />
            </div>
            <Button variant="link" className="justify-self-start" onClick={onStop}>Stop</Button>
          </>
        )}
        <p className="text-sm text-muted">The video stays on this device.</p>
      </div>
    </div>
  )
}

export function PulseRate({ value, onDone, onRedo, onNext }: {
  value?: number
  onDone: (bpm: number) => void
  onRedo: () => void
  onNext: () => void
}) {
  const [phase, setPhase] = useState<Phase>('setup')

  if (value !== undefined) {
    return (
      <div className="grid gap-8">
        <div>
          <p className="text-muted">Your resting pulse</p>
          <p className="mt-1 flex items-baseline gap-3">
            <span className="text-7xl font-semibold tracking-[-0.05em] tabular-nums">{value}</span>
            <span className="text-2xl font-medium text-muted">beats a minute</span>
          </p>
        </div>
        <Scale bpm={value} />
        <p className="max-w-2xl text-xl leading-snug">{pulseMeaning(value)}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button onClick={onNext}>Next: blood pressure</Button>
          <Button variant="link" onClick={() => { setPhase('setup'); onRedo() }}>Measure again</Button>
        </div>
      </div>
    )
  }

  if (phase === 'camera') return <CameraPulse onBpm={onDone} onStop={() => setPhase('setup')} />

  return (
    <div className="grid items-center gap-8 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="mx-auto h-52 w-full rounded-[24px] bg-[#fbeef0] p-5 sm:aspect-square sm:h-auto sm:max-h-80">
        <SetupFigure />
      </div>
      <div>
        <ol className="space-y-4 text-lg leading-snug">
          {['Sit quietly for a few minutes, facing a window or a lamp.', 'Bring your face close to the camera, in the outline.', 'Keep still for about 20 seconds. The camera reads your pulse.'].map((line, i) => (
            <li key={line} className="flex gap-4">
              <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-medium text-white">{i + 1}</span>
              {line}
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button onClick={() => setPhase('camera')}>Measure with the camera</Button>
        </div>
      </div>
    </div>
  )
}
