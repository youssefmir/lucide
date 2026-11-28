import { describe, expect, it } from 'vitest'
import { DEMO_BPM, demoBpm, demoWave } from './demoPulse'
import { pulseMeaning, USUAL_PULSE } from './PulseRate'

describe('the resting pulse', () => {
  it('reads against the usual resting range, 60 to 100 (FACTS section 19)', () => {
    expect(USUAL_PULSE).toEqual({ low: 60, high: 100 })
    for (const bpm of [60, 72, 100]) expect(pulseMeaning(bpm)).toBe('Within the usual range at rest.')
    expect(pulseMeaning(103)).toMatch(/^Faster than the usual range at rest\. .*above 120, see your GP\.$/)
    expect(pulseMeaning(52)).toMatch(/^Slower than the usual range at rest\. That is common in fit people\./)
    for (const bpm of [45, 72, 103, 130]) expect(pulseMeaning(bpm)).not.toMatch(/diagnos|disease|illness|risk/i)
  })

  it('keeps the demo reading close to 103, with a small natural drift', () => {
    expect(DEMO_BPM).toBe(103)
    const values = Array.from({ length: 200 }, (_, i) => demoBpm(i * 0.1))
    expect(Math.min(...values)).toBeGreaterThan(99)
    expect(Math.max(...values)).toBeLessThan(107)
    expect(new Set(values.map(Math.round)).size).toBeGreaterThan(2)
    const wave = demoWave(5, 103)
    expect(wave).toHaveLength(180)
    expect(Math.max(...wave)).toBeLessThanOrEqual(1)
    expect(Math.min(...wave)).toBeGreaterThanOrEqual(-1)
  })
})
