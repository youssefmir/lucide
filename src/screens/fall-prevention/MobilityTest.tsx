// The two mobility tests, made to be understood at a glance: a picture of the move, three short
// lines, a 3-2-1 countdown, then a big counter. Five chair rises (arms crossed, timed to the fifth
// stand, Warden et al. 2022) are counted by the camera, on this device, or by a tap. Timed Up and Go
// (CDC STEADI) is timed by two taps. A beep marks each count, for a member who is not looking at the
// screen. Protocols and norms: docs/FACTS.md, section 16.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, cx } from '../../ui'
import { startChairTrial, trackChairTrial, type ChairTrial, type Posture } from './chairPose'
import { MoveFigure } from './MoveFigure'
import { usePoseCamera } from './usePoseCamera'

export type MobilityTestId = 'chair' | 'walk'

export interface MobilityOutcome {
  /** Seconds to the fifth stand (chair) or until seated again (walk). Absent when not finished. */
  seconds?: number
  /** Chair: the time of each stand, in seconds. */
  splits?: number[]
  /** Chair: counted by the camera. */
  camera?: boolean
}

const RISES = 5
const COUNTDOWN = 3
/** The camera starts the countdown once the member has sat still this long. */
const SEATED_MS = 800
/** Two taps closer than this are one tap. */
const DOUBLE_TAP_MS = 350

type Mode = 'camera' | 'tap'
type Phase = 'setup' | 'framing' | 'countdown' | 'running'

const STEPS: Record<MobilityTestId, string[]> = {
  chair: [
    'Sit on a sturdy chair against a wall.',
    'Cross your arms on your chest.',
    'Stand up straight and sit back down, five times, as quickly as you safely can.',
  ],
  walk: [
    'Sit in a chair. Mark a line on the floor 3 metres away.',
    'Stand up, walk to the line at your usual pace, turn, walk back and sit down.',
    'Someone beside you taps Start, then taps again once you are seated.',
  ],
}

/** Short beeps through Web Audio. Silent when the browser has no sound. */
function useBeep() {
  const audio = useRef<AudioContext | null>(null)
  const prime = useCallback(() => {
    try {
      audio.current ??= new AudioContext()
      void audio.current.resume()
    } catch {
      // No sound: the counter still shows every count.
    }
  }, [])
  const beep = useCallback((frequency: number, ms = 150) => {
    const ctx = audio.current
    if (!ctx) return
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    const end = ctx.currentTime + ms / 1000
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.start()
    oscillator.stop(end + 0.02)
  }, [])
  useEffect(() => () => void audio.current?.close().catch(() => {}), [])
  return { prime, beep }
}

function Dots({ count }: { count: number }) {
  return (
    <div className="flex w-full max-w-xs gap-2" aria-hidden>
      {Array.from({ length: RISES }, (_, i) => (
        <span key={i} className={cx('h-2.5 flex-1 rounded-full transition-colors duration-200', i < count ? 'bg-[#5ccf8f]' : 'bg-white/25')} />
      ))}
    </div>
  )
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`

export function MobilityTest({ test, onDone }: { test: MobilityTestId; onDone: (outcome: MobilityOutcome) => void }) {
  const [mode, setMode] = useState<Mode>('tap')
  const [phase, setPhaseState] = useState<Phase>('setup')
  const [countdown, setCountdown] = useState(COUNTDOWN)
  const [count, setCount] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [notice, setNotice] = useState('')
  const [stopped, setStopped] = useState(false)
  const phaseRef = useRef<Phase>('setup')
  const startedAt = useRef<number | undefined>(undefined)
  const marks = useRef<number[]>([])
  const trial = useRef<ChairTrial | undefined>(undefined)
  const seatedSince = useRef<number | undefined>(undefined)
  const unseenSince = useRef<number | undefined>(undefined)
  const { prime, beep } = useBeep()

  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next
    setPhaseState(next)
  }, [])

  function finish(totalMs: number, splitsMs?: number[]) {
    beep(1320, 320)
    camera.close()
    setPhase('setup')
    onDone({
      seconds: Math.round(totalMs / 100) / 10,
      ...(splitsMs && { splits: splitsMs.map((ms) => Math.round(ms / 100) / 10) }),
      ...(test === 'chair' && { camera: mode === 'camera' }),
    })
  }

  function stop(message: string) {
    camera.close()
    trial.current = undefined
    setPhase('setup')
    setStopped(true)
    setNotice(message)
  }

  // The camera's frames: wait for a still seated member, start the countdown, then count the stands.
  function onFrame(posture: Posture, now: number) {
    const current = phaseRef.current
    unseenSince.current = posture === 'unseen' ? (unseenSince.current ?? now) : undefined
    if (current === 'framing') {
      seatedSince.current = posture === 'seated' ? (seatedSince.current ?? now) : undefined
      if (seatedSince.current !== undefined && now - seatedSince.current >= SEATED_MS) {
        seatedSince.current = undefined
        setCountdown(COUNTDOWN)
        setPhase('countdown')
      }
    } else if (current === 'countdown') {
      if (posture === 'upright' || (unseenSince.current !== undefined && now - unseenSince.current > 1000)) {
        setNotice(posture === 'upright' ? 'Stay seated until Go.' : '')
        setPhase('framing')
      }
    } else if (current === 'running' && trial.current) {
      const updated = trackChairTrial(trial.current, posture, now)
      trial.current = updated
      if (updated.error) {
        stop(updated.error === 'time' ? 'The test stopped after 90 seconds.' : 'The camera lost sight of you. Sit down and start again.')
        return
      }
      if (updated.marks.length !== marks.current.length) {
        marks.current = updated.marks
        setCount(updated.marks.length)
        if (updated.marks.length === RISES) finish(updated.marks[RISES - 1], updated.marks)
        else beep(880)
      }
    }
  }

  const camera = usePoseCamera(onFrame)

  useEffect(() => {
    if (camera.status !== 'failed') return
    setMode('tap')
    setPhase('setup')
    setNotice('The camera did not start. Count by tapping instead.')
  }, [camera.status, setPhase])

  // 3, 2, 1, then Go.
  useEffect(() => {
    if (phase !== 'countdown') return
    if (countdown > 0) {
      beep(660)
      const timer = window.setTimeout(() => setCountdown((c) => c - 1), 1000)
      return () => window.clearTimeout(timer)
    }
    beep(1320, 260)
    const now = performance.now()
    startedAt.current = now
    marks.current = []
    trial.current = mode === 'camera' ? startChairTrial(now) : undefined
    setCount(0)
    setElapsed(0)
    setPhase('running')
  }, [phase, countdown, beep, mode, setPhase])

  useEffect(() => {
    if (phase !== 'running') return
    const tick = window.setInterval(() => setElapsed(performance.now() - (startedAt.current ?? performance.now())), 100)
    return () => window.clearInterval(tick)
  }, [phase])

  function startTap() {
    prime()
    setMode('tap')
    setNotice('')
    setStopped(false)
    setCountdown(COUNTDOWN)
    setPhase('countdown')
  }

  function startCamera() {
    prime()
    setMode('camera')
    setNotice('')
    setStopped(false)
    seatedSince.current = undefined
    setPhase('framing')
    void camera.open()
  }

  function tap() {
    if (phaseRef.current !== 'running' || startedAt.current === undefined) return
    const t = performance.now() - startedAt.current
    if (test === 'walk') {
      finish(t)
      return
    }
    const last = marks.current.at(-1)
    if (last !== undefined && t - last < DOUBLE_TAP_MS) return
    marks.current = [...marks.current, t]
    setCount(marks.current.length)
    if (marks.current.length === RISES) finish(t, marks.current)
    else beep(880)
  }

  const onCamera = mode === 'camera' && phase !== 'setup'
  const status =
    phase === 'countdown'
      ? String(countdown)
      : phase === 'running' && test === 'chair'
        ? `${count} of ${RISES}`
        : phase === 'framing'
          ? camera.status === 'loading'
            ? 'Starting the camera'
            : camera.posture === 'unseen'
              ? 'Step back until your whole side is in view'
              : 'Sit down and keep still'
          : ''

  return (
    <div>
      <p className="sr-only" aria-live="assertive">
        {status}
      </p>

      {phase === 'setup' && (
        <div className="grid items-center gap-8 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className={cx('rounded-[24px] bg-[#f6f1ea] p-5 sm:p-6', test === 'chair' ? 'mx-auto h-52 w-full sm:aspect-square sm:h-auto sm:max-h-80' : 'aspect-[2/1]')}>
            <MoveFigure test={test} />
          </div>
          <div>
            <ol className="space-y-4 text-lg leading-snug">
              {STEPS[test].map((step, i) => (
                <li key={step} className="flex gap-4">
                  <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-medium text-white">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <p className="mt-5 text-muted">Stop if you feel unsteady. Have someone beside you.</p>
            {notice && (
              <p role="status" className="mt-4 font-medium">
                {notice}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              {test === 'chair' ? (
                <>
                  <Button onClick={startCamera}>{stopped ? 'Try again with the camera' : 'Count with the camera'}</Button>
                  <Button variant="link" onClick={startTap}>
                    Count by tapping
                  </Button>
                </>
              ) : (
                <Button onClick={startTap}>{stopped ? 'Try again' : 'Start'}</Button>
              )}
              {stopped && test === 'chair' && (
                <Button variant="link" onClick={() => onDone({})}>
                  I could not do five
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* The camera stage stays mounted, so the camera can open into it. */}
      <div hidden={!onCamera}>
        <div className="relative overflow-hidden rounded-[24px] bg-ink">
          <video ref={camera.video} muted playsInline className="block aspect-[4/3] w-full object-cover" aria-label="Live camera preview" />
          <canvas ref={camera.canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
          {phase === 'running' && (
            <div className="absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-ink/70 to-transparent p-5 text-white">
              <p className="flex items-baseline gap-2">
                <span className="text-[88px] leading-[0.85] font-semibold tracking-[-0.05em] tabular-nums">{count}</span>
                <span className="text-2xl text-white/70">of {RISES}</span>
              </p>
              <p className="text-2xl tabular-nums">{seconds(elapsed)}</p>
            </div>
          )}
          {phase === 'countdown' && (
            <div className="absolute inset-0 grid place-items-center bg-ink/40 text-white">
              <span className="text-[140px] leading-none font-semibold tabular-nums">{countdown || 'Go'}</span>
            </div>
          )}
          {phase === 'framing' && (
            <p className="absolute inset-x-0 bottom-0 bg-ink/75 px-5 py-4 text-center text-xl text-white">{status}</p>
          )}
          {phase === 'running' && (
            <div className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-ink/70 to-transparent p-5">
              <Dots count={count} />
            </div>
          )}
        </div>
        {phase === 'framing' && <p className="mt-3 text-muted">Put the phone side-on, about 2 metres away. The test starts once you sit still.</p>}
      </div>

      {mode === 'tap' && (phase === 'countdown' || phase === 'running') && (
        <button
          type="button"
          onClick={tap}
          disabled={phase !== 'running'}
          className="flex min-h-[440px] w-full flex-col items-center justify-center gap-5 rounded-[24px] bg-ink px-6 py-10 text-center text-white select-none sm:aspect-[16/9] sm:min-h-0"
        >
          {phase === 'countdown' ? (
            <>
              <span className="text-[140px] leading-none font-semibold tabular-nums">{countdown || 'Go'}</span>
              <span className="text-xl text-white/70">{test === 'chair' ? 'Sit down, arms crossed' : 'Sit down'}</span>
            </>
          ) : test === 'chair' ? (
            <>
              <span className="flex items-baseline gap-3">
                <span className="text-[120px] leading-[0.8] font-semibold tracking-[-0.05em] tabular-nums sm:text-[140px]">{count}</span>
                <span className="text-3xl text-white/70">of {RISES}</span>
              </span>
              <Dots count={count} />
              <span className="text-xl">Tap each time you are standing</span>
              <span className="text-lg text-white/70 tabular-nums">{seconds(elapsed)}</span>
            </>
          ) : (
            <>
              <span className="text-[120px] leading-none font-semibold tracking-[-0.05em] tabular-nums">{seconds(elapsed)}</span>
              <span className="text-xl">Tap once you are seated again</span>
            </>
          )}
        </button>
      )}

      {phase !== 'setup' && (
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          <Button variant="link" onClick={() => stop('Stopped. Start again when you are ready.')}>
            Stop
          </Button>
        </div>
      )}
    </div>
  )
}
