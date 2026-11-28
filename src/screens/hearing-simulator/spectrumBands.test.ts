import { describe, expect, it } from 'vitest'
import { FLOOR_DB, HIGH_HZ, LOW_HZ, TOP_DB, bandEdges, bandLevels, xOf, yOf } from './spectrumBands'

describe('spectrum axes', () => {
  it('spreads frequencies on a log axis', () => {
    expect(xOf(LOW_HZ)).toBe(0)
    expect(xOf(HIGH_HZ)).toBe(1)
    expect(xOf(1000)).toBeCloseTo(0.5)
    expect(xOf(20)).toBe(0)
  })

  it('maps levels between the floor and the top', () => {
    expect(yOf(FLOOR_DB)).toBe(0)
    expect(yOf(TOP_DB)).toBe(1)
    expect(yOf(-Infinity)).toBe(0)
    expect(yOf(0)).toBe(1)
  })
})

describe('spectrum bands', () => {
  it('cuts the axis into bands of equal log width', () => {
    const edges = bandEdges(4)
    expect(edges).toHaveLength(5)
    expect(edges[0]).toBeCloseTo(LOW_HZ)
    expect(edges[4]).toBeCloseTo(HIGH_HZ)
    expect(edges[2]).toBeCloseTo(1000)
  })

  it('averages the power of the bins in each band', () => {
    // 10 Hz per bin, everything at -60 dB except the bins from 2 kHz up, at -90 dB.
    const bins = Array.from({ length: 1200 }, (_, i) => (i * 10 >= 2000 ? -90 : -60))
    const levels = bandLevels(bins, 10, [100, 1000, 2000, 8000])
    expect(levels[0]).toBeCloseTo(-60)
    expect(levels[2]).toBeCloseTo(-90)
  })

  it('takes the nearest bin when a band is narrower than a bin', () => {
    const bins = [-200, -70, -50, -30]
    expect(bandLevels(bins, 100, [150, 160])[0]).toBe(-50)
  })

  it('treats silence as the floor', () => {
    const silence = Array.from({ length: 100 }, () => -Infinity)
    expect(bandLevels(silence, 100, [100, 150])[0]).toBe(FLOOR_DB)
  })
})
