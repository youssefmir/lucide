import { describe, expect, it } from 'vitest'
import { extraShiftProfile } from './iso7029'
import { AIDED_SHARE_RESTORED, DEFAULT_TARGET_AGE, MAX_TARGET_AGE, ageFromBand, simulatedLossDb } from './rules'

describe('hearing simulator rules', () => {
  it('reads the middle of the age band: 55 for 50 to 59', () => {
    expect(ageFromBand('50-59')).toBe(55)
    expect(ageFromBand('40-49')).toBe(45)
    expect(ageFromBand('60-69')).toBe(65)
    expect(ageFromBand('20-29')).toBe(25)
    expect(ageFromBand(' 50 – 59 ')).toBe(55)
  })

  it('returns null for a band it cannot read', () => {
    expect(ageFromBand('')).toBeNull()
    expect(ageFromBand('70+')).toBeNull()
    expect(ageFromBand('59-50')).toBeNull()
  })

  it('stops the slider at 70, where ISO 7029:2000 stops, and opens there', () => {
    expect(MAX_TARGET_AGE).toBe(70)
    expect(DEFAULT_TARGET_AGE).toBe(70)
  })

  it('plays the ISO shift without hearing aids, and what is left of it with them', () => {
    const iso = extraShiftProfile('male', 55, 70)
    expect(simulatedLossDb('male', 55, 70, false)).toEqual(iso)
    simulatedLossDb('male', 55, 70, true).forEach((loss, i) => {
      expect(loss).toBeCloseTo(iso[i] * (1 - AIDED_SHARE_RESTORED), 10)
      expect(loss).toBeLessThan(iso[i] / 2)
    })
  })
})
