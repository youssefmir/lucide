import { describe, expect, it } from 'vitest'
import {
  areaPath,
  isolatedPoints,
  lastIndex,
  linePath,
  linearScale,
  monthTicks,
  nearestIndex,
  niceStep,
  runs,
  sleepAxis,
  stepIndex,
  stepsAxis,
  tickLabel,
  ticksUpTo,
} from './chart'

const identity = (v: number) => v

describe('axes', () => {
  it('picks clean steps', () => {
    expect(niceStep(11_005, 3)).toBe(5_000)
    expect(niceStep(21_682, 3)).toBe(10_000)
    expect(niceStep(9, 3)).toBe(5)
    expect(niceStep(6, 3)).toBe(2)
    expect(niceStep(0, 3)).toBe(1)
  })

  it('lists ticks from 0 up to the max', () => {
    expect(ticksUpTo(11_005, 5_000)).toEqual([0, 5_000, 10_000])
    expect(ticksUpTo(9, 4)).toEqual([0, 4, 8])
  })

  it('keeps room above the optimal line on the steps axis', () => {
    const low = stepsAxis([3_000, null, 4_200], 9_826)
    expect(low.max).toBeCloseTo(9_826 * 1.12)
    expect(low.ticks).toEqual([0, 5_000, 10_000])
    const high = stepsAxis([21_682, 12_000], 9_826)
    expect(high.max).toBe(21_682)
    expect(high.ticks).toEqual([0, 10_000, 20_000])
  })

  it('shows at least 9 hours on the sleep axis, without a tick at 6', () => {
    expect(sleepAxis([6.1, null, 7.4])).toEqual({ max: 9, ticks: [0, 4, 8] })
    expect(sleepAxis([10.2])).toEqual({ max: 11, ticks: [0, 4, 8] })
  })

  it('writes tick labels in full under 10,000 and compact from there', () => {
    expect(tickLabel(5_000, 9_000)).toBe('5,000')
    expect(tickLabel(5_000, 11_000)).toBe('5K')
    expect(tickLabel(0, 11_000)).toBe('0')
  })

  it('maps a domain onto a range', () => {
    const y = linearScale([0, 10], [100, 0])
    expect(y(0)).toBe(100)
    expect(y(5)).toBe(50)
    expect(linearScale([3, 3], [0, 10])(3)).toBe(0)
  })
})

describe('paths', () => {
  const values = [1, 2, null, 4, null, null, 7, 8]

  it('splits the series at weeks without data', () => {
    expect(runs(values)).toEqual([[0, 1], [3], [6, 7]])
    expect(isolatedPoints(values)).toEqual([3])
  })

  it('draws one sub-path per run', () => {
    expect(linePath(values, identity, identity)).toBe('M0.0 1.0L1.0 2.0M3.0 4.0M6.0 7.0L7.0 8.0')
  })

  it('closes the area of each run on the baseline, skipping lone weeks', () => {
    expect(areaPath(values, identity, identity, 0)).toBe(
      'M0.0 0.0L0.0 1.0L1.0 2.0L1.0 0.0ZM6.0 0.0L6.0 7.0L7.0 8.0L7.0 0.0Z',
    )
  })
})

describe('hover and keys', () => {
  const values = [null, 10, null, 30, null]
  const x = (i: number) => i * 10

  it('finds the closest week with data', () => {
    expect(nearestIndex(0, values, x)).toBe(1)
    expect(nearestIndex(26, values, x)).toBe(3)
    expect(nearestIndex(99, values, x)).toBe(3)
    expect(nearestIndex(5, [null, null], x)).toBe(-1)
  })

  it('steps to the previous or next week with data, and stays at the ends', () => {
    expect(stepIndex(values, 1, 1)).toBe(3)
    expect(stepIndex(values, 3, 1)).toBe(3)
    expect(stepIndex(values, 3, -1)).toBe(1)
    expect(lastIndex(values)).toBe(3)
    expect(lastIndex([null])).toBe(-1)
  })
})

describe('monthTicks', () => {
  it('puts each month on the week that holds its 1st', () => {
    const weeks = ['2024-12-30', '2025-01-06', '2025-03-31', '2025-04-07']
    expect(monthTicks(weeks, 2025, [0, 3])).toEqual([
      { index: 0, label: 'Jan' },
      { index: 2, label: 'Apr' },
    ])
  })
})
