import { describe, expect, it } from 'vitest'
import {
  FADE_DB_PER_S,
  FLOOR_DBFS,
  REACTION_S,
  START_DBFS,
  TONE_FREQUENCIES,
  hearingAgeFrom,
  levelAt,
  thresholdAtTap,
  type ToneHz,
} from './beeps'
import { ALPHA, ISO_FREQUENCIES, agedShiftProfile } from './iso7029'
import { personalLossDb } from './rules'

/** The thresholds a typical person of this age and sex would give, from a common base level. */
function medianThresholds(age: number, sex: 'male' | 'female', base = -80): Record<ToneHz, number> {
  const entries = TONE_FREQUENCIES.map((hz) => {
    const alpha = ALPHA[sex][ISO_FREQUENCIES.indexOf(hz)]
    return [hz, base + alpha * (age - 18) ** 2]
  })
  return Object.fromEntries(entries) as Record<ToneHz, number>
}

describe('fading beeps', () => {
  it('starts loud and fades to the floor', () => {
    expect(levelAt(0)).toBe(START_DBFS)
    expect(levelAt(1)).toBe(START_DBFS - FADE_DB_PER_S)
    expect(levelAt(1000)).toBe(FLOOR_DBFS)
  })

  it('reads the threshold a reaction time before the tap', () => {
    expect(thresholdAtTap(2 + REACTION_S)).toBe(levelAt(2))
    expect(thresholdAtTap(0.1)).toBe(START_DBFS)
  })
})

describe('hearing age', () => {
  it('waits until every tone is measured', () => {
    expect(hearingAgeFrom({ 1000: -80 }, 'male')).toBeNull()
  })

  it('finds the age of a typical curve', () => {
    for (const age of [30, 45, 60, 75]) {
      expect(hearingAgeFrom(medianThresholds(age, 'male'), 'male')).toBe(age)
      expect(hearingAgeFrom(medianThresholds(age, 'female'), 'female')).toBe(age)
    }
  })

  it('ignores the absolute level: only the shape counts', () => {
    expect(hearingAgeFrom(medianThresholds(60, 'male', -60), 'male')).toBe(60)
  })

  it('gives the youngest age to a flat curve', () => {
    const flat = Object.fromEntries(TONE_FREQUENCIES.map((hz) => [hz, -85])) as Record<ToneHz, number>
    expect(hearingAgeFrom(flat, 'male')).toBe(18)
  })
})

describe('personal loss', () => {
  it('ages the ears from their hearing age', () => {
    expect(personalLossDb('male', 62, 15, false)).toEqual(agedShiftProfile('male', 62, 77))
  })

  it('loses more over the same years when the ears already sound older', () => {
    const at4k = ISO_FREQUENCIES.indexOf(4000)
    expect(personalLossDb('male', 62, 15, false)[at4k]).toBeGreaterThan(personalLossDb('male', 45, 15, false)[at4k])
  })

  it('gives back most of it with hearing aids', () => {
    const at4k = ISO_FREQUENCIES.indexOf(4000)
    expect(personalLossDb('male', 62, 15, true)[at4k]).toBeCloseTo(personalLossDb('male', 62, 15, false)[at4k] * 0.2)
  })
})
