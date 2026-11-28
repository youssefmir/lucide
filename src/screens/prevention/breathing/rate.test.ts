import { describe, expect, it } from 'vitest'
import { rateMeaning, USUAL_RANGE } from './BreathingRate'

describe('the breathing rate', () => {
  it('reads against the usual resting range, 12 to 20 breaths a minute (FACTS section 18)', () => {
    expect(USUAL_RANGE).toEqual({ low: 12, high: 20 })
    for (const rate of [12, 16, 20]) expect(rateMeaning(rate)).toBe('Within the usual range at rest.')
    expect(rateMeaning(24)).toMatch(/^Faster than usual at rest\. Sit quietly/)
    expect(rateMeaning(9)).toMatch(/^Slower than usual at rest\./)
  })

  it('never names an illness', () => {
    for (const rate of [6, 9, 16, 24, 36]) expect(rateMeaning(rate)).not.toMatch(/diagnos|disease|illness|risk/i)
  })
})
