import { describe, expect, it } from 'vitest'
import { maskOutline } from './masks'

const box = { xmin: 0.25, xmax: 0.75, ymin: 0.25, ymax: 0.75 }

describe('display masks for fall hazards', () => {
  it('shows a bounded shape and keeps the displayed image aspect ratio', () => {
    const pixels = new Uint8Array(32 * 16)
    for (let y = 4; y < 12; y += 1) pixels.fill(1, y * 32 + 10, y * 32 + 20)
    expect(maskOutline(pixels, 32, 16, box)).toEqual({
      width: 192, height: 96, path: expect.stringMatching(/^M60 24h60v1H60Z/),
    })
  })

  it('falls back to the detection box for an empty mask or a mask across the whole photo', () => {
    const pixels = new Uint8Array(32 * 16)
    expect(maskOutline(pixels, 32, 16, box)).toBeUndefined()
    expect(maskOutline(pixels.fill(1), 32, 16, box)).toBeUndefined()
  })
})
