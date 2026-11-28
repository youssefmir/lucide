import { describe, expect, it } from 'vitest'
import { describeRupture, findRupture, findRuptures, weeklyValues } from './ruptures'

const weeks = (values: number[], start = '2026-05-04') =>
  values.map((value, i) => ({ week: new Date(Date.parse(`${start}T12:00:00Z`) + i * 7 * 86_400_000).toISOString().slice(0, 10), value }))

describe('findRupture', () => {
  it('finds when walking dropped, and how much', () => {
    const series = weeks([8000, 8200, 7900, 8100, 8000, 7950, 8050, 6000, 5900, 6100, 6000, 5950])
    const r = findRupture(series, 'steps')!
    expect(r.since).toBe(series[7].week)
    expect(r.change).toBeCloseTo(-0.25, 1)
    expect(r.weeks).toBe(5)
    expect(describeRupture(r)).toContain('25 % fewer steps')
  })

  it('ignores everyday ups and downs, and a change too recent to tell', () => {
    expect(findRupture(weeks([8000, 7600, 8300, 7800, 8200, 7700, 8100, 7900, 8250, 7750]), 'steps')).toBeNull()
    expect(findRupture(weeks([8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 5000, 5000]), 'steps')).toBeNull()
  })

  it('spots a sleep change in minutes', () => {
    const r = findRupture(weeks([440, 445, 438, 442, 440, 395, 390, 392, 388]), 'sleep')!
    expect(r.change).toBeLessThan(0)
    expect(describeRupture(r)).toMatch(/minutes less sleep/)
  })
})

describe('findRuptures', () => {
  it('reads daily data by week, larger change first', () => {
    const days = Array.from({ length: 84 }, (_, i) => ({
      day: new Date(Date.parse('2026-08-03T12:00:00Z') + i * 86_400_000).toISOString().slice(0, 10),
      steps: i < 56 ? 9000 : 6000,
      sleepMinutes: 430,
    }))
    expect(weeklyValues(days, 'steps', 'day')).toHaveLength(12)
    const found = findRuptures(days, 'day')
    expect(found.map((r) => r.metric)).toEqual(['steps'])
    expect(found[0].since).toBe('2026-09-28')
  })
})
