// The member's ears against the median of people their age: today, and at the age picked on the
// slider. The ears' age comes from the beep test (beeps.ts); the medians are the ISO 7029 curves,
// 2000 edition (iso7029.ts), extended past 70 as the personal simulation does.

import { ISO_FREQUENCIES, extendedShiftProfile, type Sex } from './iso7029'

const AT_4K = ISO_FREQUENCIES.indexOf(4000)

export interface PeerRow {
  /** "Today", "At 70". */
  label: string
  /** The member's age on that row: people of this age give the median. */
  age: number
  /** The age the member's ears sound on that row. */
  ears: number
}

/** How much more the ears have lost at 4 kHz than the median of people that age, in dB. */
export function extraLossAt4kDb(sex: Sex, row: PeerRow): number {
  return extendedShiftProfile(sex, row.ears)[AT_4K] - extendedShiftProfile(sex, row.age)[AT_4K]
}

const years = (n: number) => `${n} ${n === 1 ? 'year' : 'years'}`

/** "Your ears are 4 years older than you." */
export function earsHeadline(row: PeerRow): string {
  const gap = row.ears - row.age
  if (gap > 0) return `Your ears are ${years(gap)} older than you.`
  if (gap < 0) return `Your ears are ${years(-gap)} younger than you.`
  return 'Your ears match your age.'
}

/** "4 years older · 5 dB more loss at 4 kHz", for one row of the chart. */
export function rowNote(sex: Sex, row: PeerRow): string {
  const gap = row.ears - row.age
  const db = Math.abs(Math.round(extraLossAt4kDb(sex, row)))
  if (gap > 0) return `${years(gap)} older · ${db} dB more loss at 4 kHz`
  if (gap < 0) return `${years(-gap)} younger · ${db} dB less loss at 4 kHz`
  return 'Right on the median'
}

/** The ages the chart spans, in whole decades, at least 40 to 80. */
export function ageRange(rows: readonly PeerRow[]): [number, number] {
  const ages = rows.flatMap((r) => [r.age, r.ears])
  return [Math.floor(Math.min(40, ...ages) / 10) * 10, Math.ceil(Math.max(80, ...ages) / 10) * 10]
}
