// Spotting when a habit changed in the member's watch data (Thryve's "Spot it early" challenge, on the
// prevention side: a habit that shifts, never a disease).
//
// Method: on weekly means, the single mean-shift changepoint that best splits the series in two
// (least squares over every split point, as in binary segmentation). It counts only when the split
// explains a real share of the variation, the change is large, and the new level has held for at least
// three weeks (every week since the split is closer to the new level than to the old one). Deterministic and explainable: "since the week of 6 October, 25 % fewer steps".

import type { DayValue } from './quest'

export type RuptureMetric = 'steps' | 'sleep'

export interface Rupture {
  metric: RuptureMetric
  /** The Monday of the first week at the new level (YYYY-MM-DD). */
  since: string
  before: number
  after: number
  /** after / before - 1, e.g. -0.25. */
  change: number
  /** Weeks at the new level. */
  weeks: number
}

export interface WeekValue {
  week: string
  value: number
}

/** A change smaller than this is ignored: everyday ups and downs. */
export const MIN_CHANGE = { steps: 0.15, sleep: 0.1 } as const
/** The split must explain at least this share of the variation around the overall mean. */
export const MIN_EXPLAINED = 0.45
export const MIN_WEEKS_AFTER = 3
export const MIN_WEEKS_BEFORE = 4

function mondayOf(day: string): string {
  const date = new Date(`${day}T12:00:00Z`)
  const shift = (date.getUTCDay() + 6) % 7
  return new Date(date.getTime() - shift * 86_400_000).toISOString().slice(0, 10)
}

/** Weekly means of one metric. Daily data is averaged by Monday-based week; weekly data passes through. */
export function weeklyValues(days: DayValue[], metric: RuptureMetric, granularity: 'day' | 'week'): WeekValue[] {
  const pick = (d: DayValue) => (metric === 'steps' ? d.steps : d.sleepMinutes)
  const byWeek = new Map<string, number[]>()
  for (const d of days) {
    const value = pick(d)
    if (typeof value !== 'number' || value <= 0) continue
    const week = granularity === 'week' ? d.day : mondayOf(d.day)
    byWeek.set(week, [...(byWeek.get(week) ?? []), value])
  }
  return [...byWeek]
    .map(([week, values]) => ({ week, value: values.reduce((a, b) => a + b, 0) / values.length }))
    .sort((a, b) => a.week.localeCompare(b.week))
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length
const sse = (values: number[]) => {
  const m = mean(values)
  return values.reduce((sum, v) => sum + (v - m) ** 2, 0)
}

/** The best single changepoint in a weekly series, or null when none is clear. */
export function findRupture(series: WeekValue[], metric: RuptureMetric, recentWeeks = 26): Rupture | null {
  const s = series.slice(-recentWeeks)
  if (s.length < MIN_WEEKS_BEFORE + MIN_WEEKS_AFTER) return null
  const values = s.map((w) => w.value)
  const total = sse(values)
  if (total === 0) return null
  let best: { k: number; cost: number } | null = null
  for (let k = MIN_WEEKS_BEFORE; k <= values.length - MIN_WEEKS_AFTER; k++) {
    const cost = sse(values.slice(0, k)) + sse(values.slice(k))
    if (!best || cost < best.cost) best = { k, cost }
  }
  if (!best) return null
  const before = mean(values.slice(0, best.k))
  const after = mean(values.slice(best.k))
  const change = after / before - 1
  const explained = 1 - best.cost / total
  if (Math.abs(change) < MIN_CHANGE[metric] || explained < MIN_EXPLAINED) return null
  // The new level must hold: every week since the split sits closer to it than to the old level.
  const settled = values.slice(best.k).every((v) => Math.abs(v - after) < Math.abs(v - before))
  if (!settled) return null
  return { metric, since: s[best.k].week, before, after, change, weeks: values.length - best.k }
}

/** Ruptures in steps and sleep, the larger change first. */
export function findRuptures(days: DayValue[], granularity: 'day' | 'week'): Rupture[] {
  return (['steps', 'sleep'] as const)
    .map((metric) => findRupture(weeklyValues(days, metric, granularity), metric))
    .filter((r): r is Rupture => r !== null)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
}

function weekLabel(week: string) {
  return new Date(`${week}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
}

/** One plain sentence, from the numbers only. */
export function describeRupture(r: Rupture): string {
  const pct = Math.round(Math.abs(r.change) * 100)
  const direction = r.change < 0 ? 'fewer' : 'more'
  if (r.metric === 'steps') {
    return `Since the week of ${weekLabel(r.since)}, ${pct} % ${direction} steps: about ${(Math.round(r.after / 100) * 100).toLocaleString('en')} a day, from ${(Math.round(r.before / 100) * 100).toLocaleString('en')}.`
  }
  const minutes = Math.round(Math.abs(r.after - r.before))
  return `Since the week of ${weekLabel(r.since)}, ${minutes} minutes ${r.change < 0 ? 'less' : 'more'} sleep a night on average.`
}
