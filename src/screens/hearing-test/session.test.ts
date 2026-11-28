import { describe, expect, it } from 'vitest'
import { DIN, DIN_DEMO_TRIALS } from './din'
import { canSubmit, currentSnr, isRight, runSrt, startRun, step, tripletNumber, type Run } from './session'

const typeIn = (run: Run, digits: number[]) => digits.reduce((r, digit) => step(r, { type: 'key', digit }), run)
const played = (run: Run) => step(run, { type: 'played', presentation: run.presentation })

/** Plays and answers one triplet, right or wrong. */
function respond(run: Run, right: boolean, next = [4, 5, 6]): Run {
  const heard = played(run)
  const typed = right ? heard.digits : [...heard.digits].reverse()
  return step(typeIn(heard, typed), { type: 'submit', next })
}

describe('hearing test run', () => {
  it('opens the keypad only once the triplet has played', () => {
    const run = startRun(DIN.trials, [1, 2, 3])
    expect(run.phase).toBe('playing')
    expect(typeIn(run, [1]).typed).toEqual([])
    const heard = played(run)
    expect(heard.phase).toBe('answer')
    expect(typeIn(heard, [1]).typed).toEqual([1])
  })

  it('lets the listener correct the digits before submitting', () => {
    let run = played(startRun(DIN.trials, [1, 2, 3]))
    run = typeIn(run, [1, 2, 9])
    expect(canSubmit(run)).toBe(true)
    run = step(run, { type: 'delete' })
    expect(run.typed).toEqual([1, 2])
    expect(canSubmit(run)).toBe(false)
    expect(step(run, { type: 'submit', next: [4, 5, 6] })).toBe(run)
    run = typeIn(run, [3])
    run = step(run, { type: 'submit', next: [4, 5, 6] })
    expect(run.din.correct).toEqual([true])
    expect(currentSnr(run)).toBe(-2)
    expect(run.digits).toEqual([4, 5, 6])
    expect(run.phase).toBe('playing')
  })

  it('takes three digits at most, and only the digits of the test', () => {
    let run = played(startRun(DIN.trials, [1, 2, 3]))
    run = typeIn(run, [7, 0, 1, 2, 3, 4])
    expect(run.typed).toEqual([1, 2, 3])
  })

  it('counts a triplet as right only if all three digits are right, in order', () => {
    expect(isRight([1, 2, 3], [1, 2, 3])).toBe(true)
    expect(isRight([1, 2, 4], [1, 2, 3])).toBe(false)
    expect(isRight([3, 2, 1], [1, 2, 3])).toBe(false)
    const run = respond(startRun(DIN.trials, [1, 2, 3]), false)
    expect(run.din.correct).toEqual([false])
    expect(currentSnr(run)).toBe(2)
  })

  it('ignores audio callbacks for an earlier triplet', () => {
    const run = startRun(DIN.trials, [1, 2, 3])
    expect(step(run, { type: 'played', presentation: 0 })).toBe(run)
    expect(step(run, { type: 'interrupted', presentation: 0 })).toBe(run)
  })

  it('replays a new triplet at the same ratio after an interruption, without scoring it', () => {
    let run = respond(startRun(DIN.trials, [1, 2, 3]), true)
    run = step(run, { type: 'interrupted', presentation: run.presentation })
    expect(run.phase).toBe('paused')
    run = step(run, { type: 'replay', digits: [8, 9, 1] })
    expect(run.phase).toBe('playing')
    expect(run.digits).toEqual([8, 9, 1])
    expect(currentSnr(run)).toBe(-2)
    expect(run.din.correct).toHaveLength(1)
    expect(tripletNumber(run)).toBe(2)
  })

  it('ends after 24 triplets with the threshold of presentations 5 to 25', () => {
    let run = startRun(DIN.trials, [1, 2, 3])
    for (let i = 0; i < DIN.trials; i++) {
      expect(run.phase).toBe('playing')
      expect(tripletNumber(run)).toBe(i + 1)
      run = respond(run, i % 2 === 0)
    }
    expect(run.phase).toBe('done')
    expect(runSrt(run)).toBeCloseTo(-1, 0)
  })

  it('ends after 8 triplets in demo mode', () => {
    let run = startRun(DIN_DEMO_TRIALS, [1, 2, 3])
    for (let i = 0; i < DIN_DEMO_TRIALS; i++) run = respond(run, i < 7)
    expect(run.phase).toBe('done')
    expect(run.din.correct).toHaveLength(8)
    expect(runSrt(run)).toBe(-11.2)
  })
})
