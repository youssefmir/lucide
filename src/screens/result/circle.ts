// The geometry of the 14-lever circle (issue 09). Pure functions, no React.
//
// The whole circle stands for every case of dementia. The 14 levers take 45.3 % of it, one arc
// each, sized by its share and ordered by share, clockwise from 12 o'clock. The remaining 54.7 %
// is one neutral arc: other factors (age, genes, unknown). Angles are in degrees, clockwise,
// 0 at 12 o'clock.

import { LEVERS, type Lever, type LeverId } from '../../levers'

export type SegmentId = LeverId | 'other'

export interface Segment {
  id: SegmentId
  /** Share of all dementia cases, in %. */
  share: number
  start: number
  end: number
}

const DEGREES_PER_PERCENT = 360 / 100

/** The 14 lever arcs by share, largest first (ties keep the order of LEVERS), then the rest. */
export function circleSegments(levers: readonly Pick<Lever, 'id' | 'share'>[] = LEVERS): Segment[] {
  const byShare = [...levers].sort((a, b) => b.share - a.share)
  const segments: Segment[] = []
  let at = 0
  for (const lever of byShare) {
    const end = at + lever.share * DEGREES_PER_PERCENT
    segments.push({ id: lever.id, share: lever.share, start: at, end })
    at = end
  }
  const levered = byShare.reduce((sum, lever) => sum + lever.share, 0)
  segments.push({ id: 'other', share: Math.round((100 - levered) * 10) / 10, start: at, end: 360 })
  return segments
}

/** The point at `angle` degrees on a circle of radius `r` around (cx, cy). */
export function polar(cx: number, cy: number, r: number, angle: number): [number, number] {
  const radians = (angle * Math.PI) / 180
  return [cx + r * Math.sin(radians), cy - r * Math.cos(radians)]
}

const fixed = (n: number) => Number(n.toFixed(2))

/**
 * An arc of the circle of radius r, as an SVG path, drawn clockwise. Empty when it has no length.
 * Shorter than a full turn: one arc command can't start and end on the same point.
 */
export function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  const sweep = Math.min(end - start, 359.99)
  if (sweep <= 0) return ''
  const [x0, y0] = polar(cx, cy, r, start)
  const [x1, y1] = polar(cx, cy, r, start + sweep)
  return `M${fixed(x0)} ${fixed(y0)}A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${fixed(x1)} ${fixed(y1)}`
}

/** A ring sector between radii r0 < r1, as a closed SVG path: the hit area of an arc. */
export function sectorPath(cx: number, cy: number, r0: number, r1: number, start: number, end: number): string {
  const sweep = end - start
  if (sweep <= 0) return ''
  const large = sweep > 180 ? 1 : 0
  const [ax, ay] = polar(cx, cy, r1, start)
  const [bx, by] = polar(cx, cy, r1, end)
  const [cx2, cy2] = polar(cx, cy, r0, end)
  const [dx, dy] = polar(cx, cy, r0, start)
  return [
    `M${fixed(ax)} ${fixed(ay)}`,
    `A${r1} ${r1} 0 ${large} 1 ${fixed(bx)} ${fixed(by)}`,
    `L${fixed(cx2)} ${fixed(cy2)}`,
    `A${r0} ${r0} 0 ${large} 0 ${fixed(dx)} ${fixed(dy)}`,
    'Z',
  ].join('')
}

/** The angle that leaves a gap of `px` pixels along a circle of radius r. */
export function gapAngle(px: number, r: number): number {
  return (px / r) * (180 / Math.PI)
}

/** The arc minus half a gap at each end, so that neighbours never touch. Never inverted. */
export function inset(segment: Segment, gap: number): { start: number; end: number } {
  const half = Math.min(gap / 2, (segment.end - segment.start) / 2)
  return { start: segment.start + half, end: segment.end - half }
}

export function midAngle(segment: Segment): number {
  return (segment.start + segment.end) / 2
}
