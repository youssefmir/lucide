import { describe, expect, it } from 'vitest'
import type { Direction, Line } from './acuity'
import { answer, lettersShown, nextLetter, outcome, startRun, testLines, type Run } from './run'

const LINES: Line[] = [1.0, 0.7, 0.4, 0.1].map((logMAR, i) => ({ unit: 8 - 2 * i, logMAR }))

/** Answers each letter of a run in turn: true for right, false for wrong, null for "can't see". */
function play(answers: (boolean | null)[], lines = LINES): Run {
  let run = startRun()
  for (const a of answers) {
    const other: Direction = run.letter === 'up' ? 'down' : 'up'
    run = answer(run, a === null ? null : a ? run.letter : other, lines.length)
  }
  return run
}

describe('tumbling E run', () => {
  it('never shows the same direction twice in a row', () => {
    let run = startRun()
    for (let i = 0; i < 200; i++) {
      const next = answer(run, run.letter, 1000)
      expect(next.letter).not.toBe(run.letter)
      run = next
    }
    expect(nextLetter(null, () => 0.999999)).toBe('down')
    expect(nextLetter('right', () => 0)).toBe('left')
  })

  it('passes a line with 3 right and moves to the next one', () => {
    const run = play([true, false, true, true])
    expect(run.line).toBe(1)
    expect(run.passed).toBe(0)
    expect(lettersShown(run)).toBe(0)
    expect(run.done).toBe(false)
  })

  it('ends the test on a line with 3 wrong, and scores the line above it', () => {
    const run = play([true, true, true, false, true, null, false])
    expect(run.done).toBe(true)
    expect(run.line).toBe(1)
    expect(outcome(LINES, run)).toEqual({ logMAR: 1.0, belowChart: false, topOfChart: false })
  })

  it('counts "can\'t see" as a miss', () => {
    const run = play([null, null, null])
    expect(run.done).toBe(true)
    expect(outcome(LINES, run)).toEqual({ logMAR: 1.1, belowChart: true, topOfChart: false })
  })

  it('stops after the smallest line', () => {
    const run = play(Array(12).fill(true))
    expect(run.done).toBe(true)
    expect(outcome(LINES, run)).toEqual({ logMAR: 0.1, belowChart: false, topOfChart: true })
    // Answers after the end change nothing.
    expect(answer(run, 'up', LINES.length)).toBe(run)
  })

  it('takes 3 to 5 letters per line', () => {
    expect(play([true, true, true]).line).toBe(1)
    expect(play([false, false, true, true, true]).line).toBe(1)
    expect(play([true, false, true, false]).line).toBe(0)
  })
})

describe('chart at 1 m', () => {
  it('runs from about 1/10 down to the first line at 10/10 or smaller', () => {
    for (const pxPerMm of [96 / 25.4, 5.04, 8.9, 6.3 * 3]) {
      const lines = testLines(pxPerMm)
      expect(lines[0].logMAR).toBeCloseTo(1, 1)
      expect(lines[lines.length - 1].logMAR).toBeLessThanOrEqual(0)
      expect(lines.slice(0, -1).every((l) => l.logMAR > 0)).toBe(true)
      expect(lines.length).toBeLessThanOrEqual(11)
    }
  })

  it('always has a line near the WHO threshold of 5/10', () => {
    for (const pxPerMm of [96 / 25.4, 5.04, 8.9]) {
      const near = testLines(pxPerMm).filter((l) => l.logMAR >= 0.15 && l.logMAR <= 0.45)
      expect(near.length).toBeGreaterThan(0)
    }
  })
})
