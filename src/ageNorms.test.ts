import { describe, expect, it } from 'vitest'
import { comparisonRows, groupLabel, normAt, type AgeNorm } from './ageNorms'

const TABLE: AgeNorm[] = [
  { from: 40, to: 49, value: 8 },
  { from: 50, to: 59, value: 9 },
  { from: 60, to: 69, value: 10 },
  { from: 70, to: 79, value: 11 },
  { from: 80, to: 120, value: 13 },
]

describe('age norms', () => {
  it('finds the group of an age, edges included', () => {
    expect(normAt(TABLE, 50)?.value).toBe(9)
    expect(normAt(TABLE, 59.9)?.value).toBe(9)
    expect(normAt(TABLE, 39)).toBeUndefined()
  })

  it('names closed and open groups', () => {
    expect(groupLabel(TABLE[1])).toBe('50 to 59')
    expect(groupLabel(TABLE[4])).toBe('80 and over')
  })

  it('compares with the member age, then with 70', () => {
    expect(comparisonRows(TABLE, 55, 12).map((r) => [r.label, r.typical, r.you])).toEqual([
      ['Your age', 9, 12],
      ['At 70', 11, 12],
    ])
  })

  it('keeps one row from 70 on, or when the table misses the age', () => {
    expect(comparisonRows(TABLE, 72, 12).map((r) => r.label)).toEqual(['Your age'])
    expect(comparisonRows(TABLE, 30, 12).map((r) => r.label)).toEqual(['At 70'])
  })
})
