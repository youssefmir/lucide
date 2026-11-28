import { describe, expect, it } from 'vitest'
import { look } from './cataract'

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
