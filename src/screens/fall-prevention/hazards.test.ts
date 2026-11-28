import { describe, expect, it } from 'vitest'
import { toHazards } from './hazards'

describe('photo hazard suggestions', () => {
  const box = { xmin: 0.1, ymin: 0.2, xmax: 0.4, ymax: 0.6 }

  it('keeps the strongest match per hazard type and ignores other labels', () => {
    expect(toHazards([
      { label: 'a floor rug', score: 0.2, box: { ...box, xmin: 0.3 } },
      { label: 'a loose floor mat', score: 0.6, box },
      { label: 'a cardboard box on the floor', score: 0.3, box: { ...box, xmin: 0.5, xmax: 0.8 } },
      { label: 'a chair', score: 0.9, box },
    ])).toEqual([{ type: 'rug', box }, { type: 'object', box: { ...box, xmin: 0.5, xmax: 0.8 } }])
  })

  it('clips edges to the image and skips unusable boxes', () => {
    expect(toHazards([
      { label: 'a floor rug', score: 0.8, box: { ...box, xmin: 0.8 } },
      { label: 'a loose floor mat', score: 0.6, box: { ...box, xmin: -0.1, ymax: 1.1 } },
      { label: 'a black power cable', score: 0.9, box: { ...box, ymin: NaN } },
    ])).toEqual([{ type: 'rug', box: { ...box, xmin: 0, ymax: 1 } }])
  })

  it('keeps the stronger label when two categories mark the same object', () => {
    expect(toHazards([
      { label: 'a black power cable', score: 0.14, box },
      { label: 'a pair of slippers on the floor', score: 0.29, box },
    ])).toEqual([{ type: 'shoes', box }])
  })

  it('keeps floor-level cables and drops matches high in the frame', () => {
    expect(toHazards([
      { label: 'a black power cable', score: 0.23, box: { ...box, ymin: 0.04, ymax: 0.26 } },
      { label: 'a power cord', score: 0.11, box },
    ])).toEqual([{ type: 'cable', box }])
  })
})
