import { describe, expect, it } from 'vitest'
import { formatDb, GAUGE, gaugeFraction, gaugeThreshold } from './gauge'
import { HEARING_RULE, hearingStatus } from './rules'

describe('hearing rule', () => {
  it('sits 3 dB above the normal-hearing reference', () => {
    expect(HEARING_RULE.referenceSrt + HEARING_RULE.marginDb).toBe(HEARING_RULE.orangeAbove)
  })

  it('is green up to -7.5 dB SNR and orange above it', () => {
    expect(hearingStatus(-12)).toBe('green')
    expect(hearingStatus(-7.5)).toBe('green')
    expect(hearingStatus(-7.4)).toBe('orange')
    expect(hearingStatus(2)).toBe('orange')
  })

  it('is unknown without a score', () => {
    expect(hearingStatus(null)).toBe('unknown')
    expect(hearingStatus(undefined)).toBe('unknown')
    expect(hearingStatus(Number.NaN)).toBe('unknown')
  })
})

describe('result gauge', () => {
  it('places ratios from left to right and keeps them on the scale', () => {
    expect(gaugeFraction(GAUGE.min)).toBe(0)
    expect(gaugeFraction(GAUGE.max)).toBe(1)
    expect(gaugeFraction(-5)).toBeCloseTo(0.5)
    expect(gaugeFraction(-40)).toBe(0)
    expect(gaugeFraction(25)).toBe(1)
  })

  it('turns orange at the rule threshold', () => {
    expect(gaugeThreshold).toBeCloseTo((-7.5 - GAUGE.min) / (GAUGE.max - GAUGE.min))
  })

  it('writes ratios with a true minus sign and one decimal', () => {
    expect(formatDb(-9.44)).toBe('−9.4')
    expect(formatDb(-7.5)).toBe('−7.5')
    expect(formatDb(0)).toBe('0.0')
    expect(formatDb(-0.01)).toBe('0.0')
    expect(formatDb(2)).toBe('+2.0')
  })
})
