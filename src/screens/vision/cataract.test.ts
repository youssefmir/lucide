import { describe, expect, it } from 'vitest'
import { STAGES, easeInOut, look, lookFor, severityAt } from './cataract'

const functions = (filter: string) => filter.match(/[a-z-]+(?=\()/g)

describe('cataract look', () => {
  it('blurs, tints and flattens the picture, with a glare halo', () => {
    const cataract = look(false)
    expect(cataract.base).toMatch(/blur\(2\.4px\)/)
    expect(cataract.base).toMatch(/sepia\(0\.55\)/)
    expect(cataract.base).toMatch(/contrast\(0\.72\)/)
    expect(cataract.bloomOpacity).toBeGreaterThan(0)
    expect(cataract.veilOpacity).toBeGreaterThan(0)
  })

  it('is clear after surgery', () => {
    const clear = look(true)
    expect(clear.base).toBe('blur(0px) saturate(1) sepia(0) contrast(1) brightness(1)')
    expect(clear.bloomOpacity).toBe(0)
    expect(clear.veilOpacity).toBe(0)
  })

  it('keeps the same filter functions, so the switch animates', () => {
    expect(functions(look(true).base)).toEqual(functions(look(false).base))
    expect(functions(look(true).bloom)).toEqual(functions(look(false).bloom))
  })
})

describe('cataract stages', () => {
  it('goes from clear at 0 to the advanced look at 1', () => {
    expect(severityAt(0)).toEqual({ blurPx: 0, tint: 0, contrast: 1, glare: 0 })
    expect(severityAt(1)).toEqual({ blurPx: 4, tint: 0.9, contrast: 0.58, glare: 0.9 })
    expect(severityAt(2)).toEqual(severityAt(1))
  })

  it('gets worse at every stage', () => {
    const levels = STAGES.map((s) => s.level)
    expect([...levels].sort((a, b) => a - b)).toEqual(levels)
    const looks = STAGES.map((s) => severityAt(s.level))
    for (let i = 1; i < looks.length; i++) {
      expect(looks[i].blurPx).toBeGreaterThan(looks[i - 1].blurPx)
      expect(looks[i].contrast).toBeLessThan(looks[i - 1].contrast)
    }
  })

  it('keeps the filter functions of the clear look at every stage', () => {
    for (const s of STAGES) expect(functions(lookFor(severityAt(s.level)).base)).toEqual(functions(look(true).base))
  })

  it('sweeps slowly at both ends', () => {
    expect(easeInOut(0)).toBe(0)
    expect(easeInOut(0.5)).toBe(0.5)
    expect(easeInOut(1)).toBe(1)
    expect(easeInOut(0.1)).toBeLessThan(0.1)
    expect(easeInOut(0.9)).toBeGreaterThan(0.9)
  })
})
