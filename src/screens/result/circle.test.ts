import { describe, expect, it } from 'vitest'
import { LEVERS, TOTAL_SHARE } from '../../levers'
import { arcPath, circleSegments, gapAngle, inset, midAngle, polar, sectorPath } from './circle'

describe('circleSegments', () => {
  const segments = circleSegments()
  const levers = segments.slice(0, -1)
  const other = segments[segments.length - 1]

  it('has one arc per lever, then the other factors', () => {
    expect(segments).toHaveLength(15)
    expect(other.id).toBe('other')
    expect(new Set(levers.map((s) => s.id))).toEqual(new Set(LEVERS.map((l) => l.id)))
  })

  it('adds the shares up to 45.3 %, and the rest to 54.7 %', () => {
    const total = levers.reduce((sum, s) => sum + s.share, 0)
    expect(total).toBeCloseTo(TOTAL_SHARE, 6)
    expect(other.share).toBe(54.7)
    expect(total + other.share).toBeCloseTo(100, 6)
  })

  it('orders the levers by share, ties in the order of the spec table', () => {
    const shares = levers.map((s) => s.share)
    expect(shares).toEqual([...shares].sort((a, b) => b - a))
    expect(levers.map((s) => s.id)).toEqual([
      'hearing',
      'ldl',
      'isolation',
      'education',
      'depression',
      'tbi',
      'pollution',
      'inactivity',
      'smoking',
      'diabetes',
      'vision',
      'hypertension',
      'obesity',
      'alcohol',
    ])
  })

  it('sizes each arc by its share and closes the circle', () => {
    expect(segments[0].start).toBe(0)
    for (const [i, s] of segments.entries()) {
      expect(s.end - s.start).toBeCloseTo(s.share * 3.6, 6)
      if (i > 0) expect(s.start).toBe(segments[i - 1].end)
    }
    expect(other.end).toBe(360)
    expect(other.start).toBeCloseTo(163.08, 6)
  })

  it('follows a reordered list', () => {
    const ids = circleSegments([
      { id: 'alcohol', share: 1 },
      { id: 'hearing', share: 7 },
    ]).map((s) => s.id)
    expect(ids).toEqual(['hearing', 'alcohol', 'other'])
  })
})

describe('the SVG geometry', () => {
  it("starts at 12 o'clock and turns clockwise", () => {
    const [x0, y0] = polar(100, 100, 50, 0)
    const [x90, y90] = polar(100, 100, 50, 90)
    expect([x0, y0].map((n) => Math.round(n))).toEqual([100, 50])
    expect([x90, y90].map((n) => Math.round(n))).toEqual([150, 100])
  })

  it('draws arcs with the right large-arc flag', () => {
    expect(arcPath(100, 100, 50, 0, 90)).toBe('M100 50A50 50 0 0 1 150 100')
    expect(arcPath(100, 100, 50, 0, 270)).toMatch(/A50 50 0 1 1 /)
    expect(arcPath(100, 100, 50, 10, 10)).toBe('')
  })

  it('closes the hit area of an arc', () => {
    const d = sectorPath(100, 100, 40, 60, 0, 90)
    expect(d.startsWith('M100 40A60 60 0 0 1 160 100L140 100A40 40 0 0 0 100 60')).toBe(true)
    expect(d.endsWith('Z')).toBe(true)
  })

  it('leaves a gap between neighbours, without inverting the smallest arc', () => {
    const gap = gapAngle(2, 120)
    expect(gap).toBeCloseTo(0.955, 3)
    const smallest = circleSegments().find((s) => s.id === 'alcohol')!
    const drawn = inset(smallest, gap)
    expect(drawn.end - drawn.start).toBeCloseTo(3.6 - gap, 6)
    const tiny = { id: 'alcohol' as const, share: 0.1, start: 10, end: 10.36 }
    expect(inset(tiny, 5)).toEqual({ start: 10.18, end: 10.18 })
    expect(midAngle(smallest)).toBeCloseTo((smallest.start + smallest.end) / 2, 6)
  })
})
