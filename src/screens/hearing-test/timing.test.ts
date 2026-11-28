import { describe, expect, it } from 'vitest'
import { levels, NOISE_GAIN, TRIPLET_TIMING, tripletPlan } from './timing'

describe('triplet timing', () => {
  it('starts the noise 500 ms before the first digit and stops it 300 ms after the last', () => {
    const plan = tripletPlan([0.4, 0.5, 0.45])
    expect(plan.digitStarts[0]).toBeCloseTo(0.5)
    const lastEnd = plan.digitStarts[2] + 0.45
    expect(plan.end - lastEnd).toBeCloseTo(0.3)
  })

  it('leaves a short gap between the digits', () => {
    const plan = tripletPlan([0.4, 0.5, 0.45])
    expect(plan.digitStarts[1] - (plan.digitStarts[0] + 0.4)).toBeCloseTo(TRIPLET_TIMING.gapS)
    expect(plan.digitStarts[2] - (plan.digitStarts[1] + 0.5)).toBeCloseTo(TRIPLET_TIMING.gapS)
    expect(plan.end).toBeCloseTo(0.5 + 0.4 + 0.3 + 0.5 + 0.3 + 0.45 + 0.3)
  })

  it('keeps the fades inside the lead and the tail', () => {
    expect(TRIPLET_TIMING.fadeS).toBeLessThan(TRIPLET_TIMING.tailS)
    expect(TRIPLET_TIMING.fadeS).toBeLessThan(TRIPLET_TIMING.leadS)
  })
})

describe('levels', () => {
  it('keeps the noise fixed and sets the voice to the ratio', () => {
    for (const snr of [-14, -8, -2, 0, 4, 10]) {
      const gains = levels(snr)
      expect(gains.noise).toBe(NOISE_GAIN)
      expect(20 * Math.log10(gains.digits / gains.noise)).toBeCloseTo(snr, 6)
    }
  })

  it('never asks for more than full volume', () => {
    expect(levels(10.4).digits).toBeLessThanOrEqual(1)
    expect(levels(30).digits).toBe(1)
  })
})
