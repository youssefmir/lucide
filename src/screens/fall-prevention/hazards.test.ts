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
      { label: 'a power cord', score: 0.20, box },
    ])).toEqual([{ type: 'cable', box }])
  })

  it('looks for smaller clutter with stronger matching and floor-level framing', () => {
    const toy = { xmin: 0.65, ymin: 0.63, xmax: 0.76, ymax: 0.74 }
    expect(toHazards([
      { label: 'a crumpled towel on the floor', score: 0.31, box: { ...box, ymin: 0.02, ymax: 0.27 } },
      { label: 'a low footstool in a walkway', score: 0.16, box },
      { label: 'a toy on the floor', score: 0.31, box: { xmin: 0.02, ymin: 0.30, xmax: 0.9, ymax: 0.93 } },
      { label: 'a small round ball on the floor', score: 0.29, box: toy },
      { label: 'a backpack or shopping bag on the floor', score: 0.29, box },
    ])).toEqual([{ type: 'toy', box: toy }, { type: 'bag', box }])
  })
})
