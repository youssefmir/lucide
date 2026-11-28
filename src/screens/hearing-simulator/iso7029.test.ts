import { describe, expect, it } from 'vitest'
import { ALPHA, ISO_FREQUENCIES, extraShiftProfile, medianShiftDb, shiftProfile } from './iso7029'

const at = (hz: number) => ISO_FREQUENCIES.indexOf(hz as (typeof ISO_FREQUENCIES)[number])

describe('ISO 7029:2000 median threshold shift', () => {
  it('uses the α values of docs/FACTS.md, section 7', () => {
    expect(ISO_FREQUENCIES).toEqual([125, 250, 500, 1000, 1500, 2000, 3000, 4000, 6000, 8000])
    expect(ALPHA.male).toEqual([0.003, 0.003, 0.0035, 0.004, 0.0055, 0.007, 0.0115, 0.016, 0.018, 0.022])
    expect(ALPHA.female).toEqual([0.003, 0.003, 0.0035, 0.004, 0.005, 0.006, 0.0075, 0.009, 0.012, 0.015])
  })

  it('matches the example of the standard: a man of 60 at 4 kHz, 28.2 dB above age 18', () => {
    expect(shiftProfile('male', 60)[at(4000)]).toBeCloseTo(28.2, 1)
  })

  it('is α × (age − 18)², zero at 18', () => {
    expect(medianShiftDb(0.022, 18)).toBe(0)
    expect(medianShiftDb(0.022, 70)).toBeCloseTo(0.022 * 52 * 52, 10)
    expect(medianShiftDb(0.009, 45)).toBeCloseTo(0.009 * 27 * 27, 10)
  })

  it('holds the age inside 18 to 70, where the standard is valid', () => {
    expect(medianShiftDb(0.016, 10)).toBe(0)
    expect(medianShiftDb(0.016, 85)).toBe(medianShiftDb(0.016, 70))
  })

  it('simulates only the difference between the current age and the target age', () => {
    // The demo member: a man of 55 (band 50 to 59) heard at 70.
    const extra = extraShiftProfile('male', 55, 70)
    ISO_FREQUENCIES.forEach((_, i) => {
      expect(extra[i]).toBeCloseTo(ALPHA.male[i] * ((70 - 18) ** 2 - (55 - 18) ** 2), 10)
    })
    expect(extra[at(4000)]).toBeCloseTo(21.36, 2)
    expect(extra[at(8000)]).toBeCloseTo(29.37, 2)
  })

  it('gives no shift for a target at or below the current age', () => {
    expect(extraShiftProfile('female', 55, 55).every((v) => v === 0)).toBe(true)
    expect(extraShiftProfile('female', 55, 40).every((v) => v === 0)).toBe(true)
  })

  it('grows with age and with frequency', () => {
    for (const sex of ['male', 'female'] as const) {
      const at60 = shiftProfile(sex, 60)
      const at70 = shiftProfile(sex, 70)
      at60.forEach((v, i) => {
        expect(at70[i]).toBeGreaterThan(v)
        if (i > 0) expect(v).toBeGreaterThanOrEqual(at60[i - 1])
      })
    }
  })
})
