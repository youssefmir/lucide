import { useEffect, useRef, useState } from 'react'
import { Button, Chip, cx } from '../../ui'
import type { HearingAudio } from './audio'
import { COPY } from './copy'
import { DIGITS, triplet } from './din'
import { Alert } from './parts'
import { canSubmit, currentSnr, runSrt, startRun, step, tripletNumber, type Run, type RunEvent } from './session'

/** A short pause between one answer and the next triplet's noise. */
const NEXT_DELAY_S = 0.35

const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/** Enter confirms the digits unless the focus is on another control of the page. */
const ownsEnter = (target: EventTarget | null) =>
  !(target instanceof HTMLElement) || target === document.body || target.closest('[data-keypad]') !== null

/** The test itself: each triplet plays once, then the listener types it, corrects it and confirms. */
export function TripletRun({
  audio,
  trials,
  onDone,
  onStop,
}: {
  audio: () => HearingAudio
  trials: number
  onDone: (srt: number) => void
  onStop: () => void
}) {
  const [run, setRun] = useState<Run>(() => startRun(trials, triplet()))
  const [error, setError] = useState<string | null>(null)
  const reported = useRef(false)
  const send = (event: RunEvent) => setRun((r) => step(r, event))
  const submit = () => send({ type: 'submit', next: triplet() })

  // One playback per presentation. Leaving the phase stops the sound.
  useEffect(() => {
    if (run.phase !== 'playing') return
    const controller = new AbortController()
    const { presentation, digits } = run
    const snr = currentSnr(run)
    // Inside a promise, so that a browser without Web Audio lands in the catch below.
    Promise.resolve()
      .then(() =>
        audio().playTriplet(digits, snr, {
          signal: controller.signal,
          delay: presentation > 1 ? NEXT_DELAY_S : undefined,
        }),
      )
      .then(() => setRun((r) => step(r, { type: 'played', presentation })))
      .catch(() => {
        if (controller.signal.aborted) return
        setError(COPY.soundFailed)
        setRun((r) => step(r, { type: 'interrupted', presentation }))
      })
    return () => controller.abort()
    // Keyed on the presentation: its digits and ratio never change.
  }, [run.phase, run.presentation])

  // A hidden tab cuts the triplet off: it is played again, with new digits, on resume.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) setRun((r) => step(r, { type: 'interrupted', presentation: r.presentation }))
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    if (run.phase !== 'done' || reported.current) return
    reported.current = true
    onDone(runSrt(run))
  }, [run, onDone])

  // The keyboard works too: digits, Backspace and Enter.
  useEffect(() => {
    if (run.phase !== 'answer') return
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTextField(e.target)) return
      const digit = Number(e.key)
      if ((DIGITS as readonly number[]).includes(digit)) {
        e.preventDefault()
        send({ type: 'key', digit })
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        send({ type: 'delete' })
      } else if (e.key === 'Enter' && ownsEnter(e.target)) {
        e.preventDefault()
        submit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [run.phase])

  const answering = run.phase === 'answer'
  const done = run.din.correct.length
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Chip>{COPY.test.round(tripletNumber(run), run.trials)}</Chip>
        <p aria-live="polite" className="flex items-center gap-2.5 text-lg font-medium tracking-[-0.02em]">
          {run.phase === 'playing' && (
            <span aria-hidden className="size-2.5 rounded-full bg-ink motion-safe:animate-pulse" />
          )}
          {run.phase === 'playing' ? COPY.test.listen : answering ? COPY.test.type : null}
        </p>
      </div>

      <div
        role="progressbar"
        aria-label={COPY.test.round(tripletNumber(run), run.trials)}
        aria-valuemin={0}
        aria-valuemax={run.trials}
        aria-valuenow={done}
        className="h-1 overflow-hidden rounded-full bg-line"
      >
        <div className="h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${(done / run.trials) * 100}%` }} />
      </div>

      {run.phase === 'paused' ? (
        <div className="flex flex-col gap-4">
          <Alert>{error ?? COPY.test.paused}</Alert>
          <Button
            className="self-start"
            onClick={() => {
              setError(null)
              send({ type: 'replay', digits: triplet() })
            }}
          >
            {COPY.test.resume}
          </Button>
        </div>
      ) : (
        <div data-keypad className="flex flex-col gap-5">
          <div className="flex justify-center gap-3" aria-label={COPY.test.slots} role="group">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={cx(
                  'grid size-16 place-items-center rounded-2xl border bg-white text-3xl font-medium tabular-nums',
                  answering && i === run.typed.length ? 'border-ink' : 'border-line',
                )}
              >
                {run.typed[i] ?? ''}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={!answering || run.typed.length >= 3}
                onClick={() => send({ type: 'key', digit })}
                className={cx(
                  'h-16 rounded-full border border-line bg-pill text-2xl font-medium tabular-nums transition-colors',
                  'hover:border-ink active:bg-panel disabled:opacity-40 disabled:hover:border-line',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                )}
              >
                {digit}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              className="min-w-40 flex-1 justify-center"
              disabled={!answering || run.typed.length === 0}
              onClick={() => send({ type: 'delete' })}
            >
              {COPY.test.delete}
            </Button>
            <Button className="min-w-48 flex-1" disabled={!canSubmit(run)} onClick={submit}>
              {COPY.test.confirm}
            </Button>
          </div>
          <p className="text-sm leading-relaxed font-light text-muted">{COPY.test.hint}</p>
        </div>
      )}

      <Button variant="link" className="self-start" onClick={onStop}>
        {COPY.test.stop}
      </Button>
    </div>
  )
}
