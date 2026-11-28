// The tumbling E test, as plain state: lines from logMAR 1.0 downwards, 5 letters per line, a line
// passes with 3 right. The screen only draws the state and feeds it the answers.

import { chartLines, DIRECTIONS, LETTERS_PER_LINE, type Direction, type Line } from './acuity'

/** The test is read from 1 m (spec, screen 4). */
export const TEST_DISTANCE_MM = 1000
/** A line passes with 3 letters right out of 5. */
export const PASS_MARK = 3

/**
 * The lines for this screen at 1 m: from about logMAR 1.0 (1/10) down to the first line at 10/10
 * or smaller. Lines the screen cannot draw apart are merged by `chartLines`.
 */
export function testLines(devicePxPerMm: number, distanceMm = TEST_DISTANCE_MM): Line[] {
  const lines = chartLines(distanceMm, devicePxPerMm)
  const last = lines.findIndex((l) => l.logMAR <= 0)
  return last < 0 ? lines : lines.slice(0, last + 1)
}

export interface Run {
  /** Index of the line on screen. */
  line: number
  /** Letters right and wrong so far on this line. */
  right: number
  wrong: number
  /** The way the E on screen opens. */
  letter: Direction
  /** Index of the smallest line passed, -1 before the first. */
  passed: number
  done: boolean
}

export type Random = () => number

/** A random direction, never the same as the letter before it. */
export function nextLetter(previous: Direction | null, random: Random = Math.random): Direction {
  const choices = previous ? DIRECTIONS.filter((d) => d !== previous) : DIRECTIONS
  return choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))]
}

export function startRun(random: Random = Math.random): Run {
  return { line: 0, right: 0, wrong: 0, letter: nextLetter(null, random), passed: -1, done: false }
}

/**
 * One answer. `null` means "I can't see it" and counts as a miss. A line ends as soon as its
 * outcome is known: 3 right pass it, 3 wrong fail it and end the test.
 */
export function answer(run: Run, given: Direction | null, lineCount: number, random: Random = Math.random): Run {
  if (run.done) return run
  const hit = given === run.letter
  const right = run.right + (hit ? 1 : 0)
  const wrong = run.wrong + (hit ? 0 : 1)
  const letter = nextLetter(run.letter, random)
  if (right >= PASS_MARK) {
    const last = run.line + 1 >= lineCount
    return { line: last ? run.line : run.line + 1, right: 0, wrong: 0, letter, passed: run.line, done: last }
  }
  if (wrong > LETTERS_PER_LINE - PASS_MARK) return { ...run, right, wrong, done: true }
  return { ...run, right, wrong, letter }
}

/** Letters answered on the line on screen. */
export const lettersShown = (run: Run) => run.right + run.wrong

export interface Outcome {
  /** Estimated acuity, logMAR: the smallest line passed. */
  logMAR: number
  /** True when even the first line (about 1/10) was missed. */
  belowChart: boolean
  /** True when the smallest line of the chart (10/10 or smaller) was passed. */
  topOfChart: boolean
}

/**
 * The result of a finished run: the logMAR of the smallest line passed. When even the first line is
 * missed, one line (0.1 logMAR) above it, as in Pulsar.
 */
export function outcome(lines: Line[], run: Run): Outcome {
  if (run.passed < 0) {
    const first = lines[0]?.logMAR ?? 1
    return { logMAR: Number((first + 0.1).toFixed(2)), belowChart: true, topOfChart: false }
  }
  return { logMAR: lines[run.passed].logMAR, belowChart: false, topOfChart: run.passed === lines.length - 1 }
}
