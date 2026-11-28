import { describe, expect, it } from 'vitest'
import { ORANGE_ABOVE_LOGMAR, visionStatus } from './rules'

describe('vision lever', () => {
  it('turns orange worse than 5/10, the WHO threshold', () => {
    expect(ORANGE_ABOVE_LOGMAR).toBe(0.3)
    expect(visionStatus(0.31)).toBe('orange')
    expect(visionStatus(0.44)).toBe('orange')
    expect(visionStatus(1.1)).toBe('orange')
  })

  it('stays green at 5/10 or better', () => {
    expect(visionStatus(0.3)).toBe('green')
    expect(visionStatus(0.1 + 0.2)).toBe('green')
    expect(visionStatus(0.26)).toBe('green')
    expect(visionStatus(0)).toBe('green')
    expect(visionStatus(-0.11)).toBe('green')
  })

  it('is unknown without a result', () => {
    expect(visionStatus(null)).toBe('unknown')
    expect(visionStatus(undefined)).toBe('unknown')
    expect(visionStatus(Number.NaN)).toBe('unknown')
  })
})
