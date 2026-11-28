import { describe, expect, it } from 'vitest'
import { WHO_PM25_24H, WHO_PM25_ANNUAL } from './constants'
import { aboveDailyGuideline, comparedWith, pollutionStatus, round1 } from './rules'

describe('WHO 2021 guidelines for PM2.5 (docs/FACTS.md, section 12)', () => {
  it('are 5 µg/m³ as an annual mean and 15 µg/m³ over 24 hours', () => {
    expect(WHO_PM25_ANNUAL).toBe(5)
    expect(WHO_PM25_24H).toBe(15)
  })
})

describe('pollutionStatus', () => {
  it('turns orange when the 12-month mean is above the annual guideline', () => {
    expect(pollutionStatus(11.2)).toBe('orange')
    expect(pollutionStatus(5.1)).toBe('orange')
    expect(pollutionStatus(5.05)).toBe('orange')
  })

  it('stays green at or below the guideline, as shown on screen', () => {
    expect(pollutionStatus(5)).toBe('green')
    expect(pollutionStatus(4.2)).toBe('green')
    // 5.04 is shown as "5.0", so it must not look orange.
    expect(pollutionStatus(5.04)).toBe('green')
  })

  it('is unknown without a reading', () => {
    expect(pollutionStatus(null)).toBe('unknown')
    expect(pollutionStatus(undefined)).toBe('unknown')
    expect(pollutionStatus(Number.NaN)).toBe('unknown')
  })
})

describe('aboveDailyGuideline', () => {
  it('compares a daily mean with 15 µg/m³, at screen precision', () => {
    expect(aboveDailyGuideline(22.5)).toBe(true)
    expect(aboveDailyGuideline(15.1)).toBe(true)
    expect(aboveDailyGuideline(15)).toBe(false)
    expect(aboveDailyGuideline(15.04)).toBe(false)
  })
})

describe('comparedWith', () => {
  it('words a mean against a guideline, never overstating', () => {
    expect(comparedWith(4, 5)).toBe('within')
    expect(comparedWith(5, 5)).toBe('within')
    expect(comparedWith(5.3, 5)).toBe('just above')
    expect(comparedWith(7.5, 5)).toBe('1.5 times')
    expect(comparedWith(9.99, 5)).toBe('twice')
    expect(comparedWith(9.9, 5)).toBe('1.9 times')
    expect(comparedWith(10, 5)).toBe('twice')
    expect(comparedWith(11.2, 5)).toBe('more than twice')
    expect(comparedWith(15, 5)).toBe('3 times')
    expect(comparedWith(16, 5)).toBe('more than 3 times')
    expect(comparedWith(22.5, 15)).toBe('1.5 times')
  })

  it('rounds like the screen', () => {
    expect(round1(10.186)).toBe(10.2)
    expect(round1(4.95)).toBe(5)
  })
})
