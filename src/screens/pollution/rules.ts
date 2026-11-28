/**
 * The `pollution` lever rule (spec, "Rules in code"; issue 08). Provisional, to review with
 * an Alan doctor (issue 12). Values and sources: ./constants.ts.
 */
import type { LeverStatus } from '../../levers'
import { WHO_PM25_24H, WHO_PM25_ANNUAL } from './constants'

/** Rounds to the precision shown on screen, 0.1 µg/m³. */
export function round1(value: number): number {
  return Math.round(value * 10) / 10
}

/**
 * Orange when the mean PM2.5 over the last 12 months is above the WHO 2021 annual guideline
 * (5 µg/m³), green at or below it, unknown without a reading. The mean is compared at the
 * precision shown on screen, so the colour always matches the number.
 */
export function pollutionStatus(annualMean: number | null | undefined): LeverStatus {
  if (annualMean == null || !Number.isFinite(annualMean)) return 'unknown'
  return round1(annualMean) > WHO_PM25_ANNUAL ? 'orange' : 'green'
}

/** Whether a daily mean is above the WHO 2021 24-hour guideline (15 µg/m³), at screen precision. */
export function aboveDailyGuideline(dayMean: number): boolean {
  return round1(dayMean) > WHO_PM25_24H
}

/** How the meter shows a mean: the axis runs to 3 times the annual guideline, or further for a higher mean. */
export function meterScale(mean: number, guideline: number): { max: number; fill: number; mark: number } {
  const max = Math.max(guideline * 3, Math.ceil((mean * 1.2) / guideline) * guideline)
  const clamp = (value: number) => Math.min(Math.max(value / max, 0), 1)
  return { max, fill: clamp(mean), mark: clamp(guideline) }
}

/**
 * A mean against a guideline, in words, for the copy: "within", "just above", "1.6 times",
 * "twice", "more than twice", "more than 3 times". Rounded down, so it never overstates.
 */
export function comparedWith(mean: number, guideline: number): string {
  const ratio = round1(mean) / guideline
  if (ratio <= 1) return 'within'
  if (ratio < 1.1) return 'just above'
  if (ratio < 2) return `${(Math.floor(ratio * 10) / 10).toFixed(1)} times`
  const whole = Math.floor(ratio)
  const times = whole === 2 ? 'twice' : `${whole} times`
  return ratio === whole ? times : `more than ${times}`
}
