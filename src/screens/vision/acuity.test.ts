import { describe, expect, it } from 'vitest'
import { acuityLabel, chartLines, decimalAcuity, formatTenths, letterMm, logMARof, snellen, tenths } from './acuity'

describe('letter geometry (from Pulsar)', () => {
  it('sizes letters on the logMAR scale', () => {
    // 20/20 at 40 cm is about 0.58 mm tall (Pulsar's own check).
    expect(letterMm(0, 400)).toBeCloseTo(0.582, 2)
    expect(logMARof(letterMm(0.3, 650), 650)).toBeCloseTo(0.3, 6)
    expect(snellen(0)).toBe('20/20')
    expect(snellen(0.3)).toBe('20/40')
  })

  it('matches the heights of docs/FACTS.md, section 8b', () => {
    expect(letterMm(0, 500)).toBeCloseTo(0.73, 2)
    expect(letterMm(0, 1000)).toBeCloseTo(1.45, 2)
    expect(letterMm(0, 3000)).toBeCloseTo(4.36, 2)
    expect(letterMm(0, 6000)).toBeCloseTo(8.73, 2)
  })

  it('draws lines at 1 m from logMAR 1.0 downwards, each smaller than the one before', () => {
    // A 96 dpi monitor, and a dense laptop screen.
    for (const pxPerMm of [96 / 25.4, 8.9]) {
      const lines = chartLines(1000, pxPerMm)
      expect(lines[0].logMAR).toBeGreaterThan(0.95)
      expect(lines[0].logMAR).toBeLessThan(1.05)
      for (let i = 1; i < lines.length; i++) {
        expect(lines[i].logMAR).toBeLessThan(lines[i - 1].logMAR)
        expect(lines[i].unit).toBeLessThan(lines[i - 1].unit)
      }
      expect(lines[lines.length - 1].unit).toBe(1)
    }
  })
})

describe('acuity in tenths', () => {
  it('follows the equivalents of docs/FACTS.md, section 8d', () => {
    expect(decimalAcuity(0)).toBe(1)
    expect(decimalAcuity(1)).toBeCloseTo(0.1, 10)
    expect(tenths(0)).toBe(10)
    expect(tenths(0.3)).toBe(5)
    expect(tenths(0.5)).toBe(3.2)
    expect(tenths(1)).toBe(1)
  })

  it('writes the French scale', () => {
    expect(formatTenths(0.3)).toBe('5/10')
    expect(formatTenths(0.5)).toBe('3.2/10')
    expect(formatTenths(1)).toBe('1/10')
    expect(formatTenths(0)).toBe('10/10')
    // Better than 10/10 is past the end of the chart.
    expect(formatTenths(-0.11)).toBe('10/10')
    // Just worse than 5/10 never rounds up to it.
    expect(formatTenths(0.31)).toBe('4.9/10')
  })

  it('says when even the largest letters were missed', () => {
    expect(acuityLabel(1)).toBe('1/10')
    expect(acuityLabel(1.04)).toBe('0.9/10')
    expect(acuityLabel(1.05)).toBe('Below 1/10')
    expect(acuityLabel(1.1)).toBe('Below 1/10')
    expect(acuityLabel(0.2)).toBe('6.3/10')
  })
})
