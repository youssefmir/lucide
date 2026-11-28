// One run of the hearing test as a pure state machine, so the screen only plays sound and renders:
// play a triplet, let the listener type and correct three digits, submit, and move the ratio.
import { answer, DIGITS, dinDone, srt, startDin, type DinState } from './din'

export type RunPhase = 'playing' | 'answer' | 'paused' | 'done'

export interface Run {
  /** Triplets in this run: 24, or 8 in demo mode. */
  trials: number
  din: DinState
  /** The triplet being played or answered. */
  digits: number[]
  /** What the listener has typed so far, up to three digits. */
  typed: number[]
  phase: RunPhase
  /** Counts the presentations, so that a late audio callback for an earlier one is ignored. */
  presentation: number
}

export type RunEvent =
  /** The triplet finished playing. */
  | { type: 'played'; presentation: number }
  /** The triplet was cut off (tab hidden, audio error): it does not count. */
  | { type: 'interrupted'; presentation: number }
  /** Play a new triplet at the same ratio after an interruption. */
  | { type: 'replay'; digits: number[] }
  | { type: 'key'; digit: number }
  | { type: 'delete' }
  /** Score the typed triplet; `next` is the triplet to play if the run goes on. */
  | { type: 'submit'; next: number[] }

export const startRun = (trials: number, digits: number[]): Run => ({
  trials,
  din: startDin(),
  digits,
  typed: [],
  phase: 'playing',
  presentation: 1,
})

/** Signal-to-noise ratio of the triplet being played or answered, dB. */
export const currentSnr = (run: Run) => run.din.snrs[run.din.snrs.length - 1]

/** Number of the triplet being played or answered, from 1. */
export const tripletNumber = (run: Run) => Math.min(run.trials, run.din.correct.length + 1)

export const canSubmit = (run: Run) => run.phase === 'answer' && run.typed.length === 3

/** A triplet counts as right only if all three digits are right, in order. */
export const isRight = (typed: readonly number[], played: readonly number[]) =>
  typed.length === played.length && typed.every((digit, i) => digit === played[i])

export function step(run: Run, event: RunEvent): Run {
  switch (event.type) {
    case 'played':
      return run.phase === 'playing' && event.presentation === run.presentation ? { ...run, phase: 'answer' } : run
    case 'interrupted':
      return run.phase === 'playing' && event.presentation === run.presentation ? { ...run, phase: 'paused' } : run
    case 'replay':
      return run.phase === 'paused'
        ? { ...run, digits: event.digits, typed: [], phase: 'playing', presentation: run.presentation + 1 }
        : run
    case 'key':
      return run.phase === 'answer' && run.typed.length < 3 && (DIGITS as readonly number[]).includes(event.digit)
        ? { ...run, typed: [...run.typed, event.digit] }
        : run
    case 'delete':
      return run.phase === 'answer' && run.typed.length > 0 ? { ...run, typed: run.typed.slice(0, -1) } : run
    case 'submit': {
      if (!canSubmit(run)) return run
      const din = answer(run.din, isRight(run.typed, run.digits))
      if (dinDone(din, run.trials)) return { ...run, din, typed: [], phase: 'done' }
      return { ...run, din, digits: event.next, typed: [], phase: 'playing', presentation: run.presentation + 1 }
    }
  }
}

/** The run's speech reception threshold, dB SNR. */
export const runSrt = (run: Run) => srt(run.din, run.trials)
