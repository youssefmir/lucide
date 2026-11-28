/**
 * Median age-related hearing threshold shift, ISO 7029:2000 (section 3.2 and Table 1).
 *
 *   ΔH = α × (age − 18)²   in dB, relative to the median threshold at age 18,
 *   for an otologically normal population, valid from 18 to 70 years inclusive.
 *
 * Source: docs/FACTS.md, section 7. The 2000 edition has been replaced by ISO 7029:2017,
 * whose equations we could not read: say "the ISO 7029 standard, 2000 edition".
 * It is a population median: it does not describe the hearing of any one person.
 */

export type Sex = 'male' | 'female'

/** The frequencies of Table 1, in Hz. */
export const ISO_FREQUENCIES = [125, 250, 500, 1000, 1500, 2000, 3000, 4000, 6000, 8000] as const

/** α in dB per year², one value per entry of ISO_FREQUENCIES (docs/FACTS.md, section 7). */
export const ALPHA: Readonly<Record<Sex, readonly number[]>> = {
  male: [0.003, 0.003, 0.0035, 0.004, 0.0055, 0.007, 0.0115, 0.016, 0.018, 0.022],
  female: [0.003, 0.003, 0.0035, 0.004, 0.005, 0.006, 0.0075, 0.009, 0.012, 0.015],
}

/** The model is valid from 18 to 70 years inclusive. */
export const ISO_MIN_AGE = 18
export const ISO_MAX_AGE = 70

function clampAge(age: number): number {
  return Math.min(ISO_MAX_AGE, Math.max(ISO_MIN_AGE, age))
}

/** ΔH = α × (age − 18)², with the age held inside the 18 to 70 range of the standard. */
export function medianShiftDb(alpha: number, age: number): number {
  const years = clampAge(age) - ISO_MIN_AGE
  return alpha * years * years
}

/** The median threshold shift at every ISO frequency for one sex and age, in dB. */
export function shiftProfile(sex: Sex, age: number): number[] {
  return ALPHA[sex].map((alpha) => medianShiftDb(alpha, age))
}

/**
 * The extra shift between the member's age and a target age: ΔH(target) − ΔH(current).
 * The member already hears like someone their age, so only the difference is simulated.
 * A target below the current age gives no shift.
 */
export function extraShiftProfile(sex: Sex, currentAge: number, targetAge: number): number[] {
  const from = clampAge(currentAge)
  const to = Math.max(from, clampAge(targetAge))
  return ALPHA[sex].map((alpha) => medianShiftDb(alpha, to) - medianShiftDb(alpha, from))
}

/**
 * The oldest age the personal simulation reaches. Past 70 the formula of the standard is extended
 * as it is (an extrapolation): ears that sound 62 today are aged to 77 when their owner turns 70.
 */
export const EXTENDED_MAX_AGE = 90

/** ΔH(to) − ΔH(from), with the formula extended up to EXTENDED_MAX_AGE (see above). */
export function agedShiftProfile(sex: Sex, fromAge: number, toAge: number): number[] {
  const clamp = (age: number) => Math.min(EXTENDED_MAX_AGE, Math.max(ISO_MIN_AGE, age))
  const from = clamp(fromAge)
  const to = Math.max(from, clamp(toAge))
  return ALPHA[sex].map((alpha) => alpha * ((to - ISO_MIN_AGE) ** 2 - (from - ISO_MIN_AGE) ** 2))
}

/** The median shift at `age`, extended past 70 like agedShiftProfile. Up to 70 it is shiftProfile. */
export function extendedShiftProfile(sex: Sex, age: number): number[] {
  return agedShiftProfile(sex, ISO_MIN_AGE, age)
}
