// The constants of the hearing simulator, each with its source.
// Provisional, to review with an Alan doctor (issue 12).

import { ISO_MAX_AGE, agedShiftProfile, extraShiftProfile, type Sex } from './iso7029'

/** The slider stops at 70, where ISO 7029:2000 stops (docs/FACTS.md, section 7). */
export const MAX_TARGET_AGE = ISO_MAX_AGE

/** The demo opens at the end of the slider (issue 05). */
export const DEFAULT_TARGET_AGE = MAX_TARGET_AGE

/**
 * "With hearing aids" gives back this share of the simulated loss, at every frequency.
 * A demo choice, not a fitting rule: real hearing aids are fitted to each person's
 * audiogram. The screen only says "much of it", never this number.
 */
export const AIDED_SHARE_RESTORED = 0.8

/** When the member can't be loaded: U0211, a man aged 50 to 59 (the spec's default member). */
export const FALLBACK_MEMBER: { sex: Sex; ageBand: string } = { sex: 'male', ageBand: '50-59' }

/**
 * The member's age: the middle of their age band, 55 for 50 to 59 (issue 05).
 * Returns null when the band can't be read.
 */
export function ageFromBand(ageBand: string): number | null {
  const match = /^\s*(\d{1,3})\s*[-–]\s*(\d{1,3})\s*$/.exec(ageBand)
  if (!match) return null
  const low = Number(match[1])
  const high = Number(match[2])
  if (high < low) return null
  return Math.round((low + high) / 2)
}

/**
 * The loss the bank plays, in dB per ISO frequency: the median shift between the member's
 * age and the target age, less what hearing aids give back when they are on.
 */
export function simulatedLossDb(sex: Sex, currentAge: number, targetAge: number, aided: boolean): number[] {
  const keep = aided ? 1 - AIDED_SHARE_RESTORED : 1
  return extraShiftProfile(sex, currentAge, targetAge).map((loss) => loss * keep)
}

/**
 * The personal loss, after the beep test: the member's ears age from where they are today (their
 * hearing age, beeps.ts) for the years between now and the target age. Hearing loss speeds up with
 * age, so ears that already sound older lose more over the same years.
 */
export function personalLossDb(sex: Sex, hearingAge: number, years: number, aided: boolean): number[] {
  const keep = aided ? 1 - AIDED_SHARE_RESTORED : 1
  return agedShiftProfile(sex, hearingAge, hearingAge + Math.max(0, years)).map((loss) => loss * keep)
}
