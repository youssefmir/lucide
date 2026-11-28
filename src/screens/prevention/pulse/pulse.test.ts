import { describe, expect, it } from 'vitest'
import { DEMO_BPM, demoBpm, demoWave, drawDemoBpm } from './demoPulse'
import { pulseMeaning, USUAL_PULSE } from './PulseRate'

describe('the resting pulse', () => {
  it('reads against the usual resting range, 60 to 100 (FACTS section 19)', () => {
    expect(USUAL_PULSE).toEqual({ low: 60, high: 100 })
    for (const bpm of [60, 72, 100]) expect(pulseMeaning(bpm)).toBe('Within the usual range at rest.')
    expect(pulseMeaning(103)).toMatch(/^Faster than the usual range at rest\. .*above 120, see your GP\.$/)
    expect(pulseMeaning(52)).toMatch(/^Slower than the usual range at rest\. That is common in fit people\./)
    for (const bpm of [45, 72, 103, 130]) expect(pulseMeaning(bpm)).not.toMatch(/diagnos|disease|illness|risk/i)
  })

  it('draws the demo reading between 88 and 96, with a small natural drift', () => {
    expect(drawDemoBpm(() => 0)).toBe(88)
    expect(drawDemoBpm(() => 0.999)).toBe(96)
    expect(DEMO_BPM).toBe(92)
    const values = Array.from({ length: 200 }, (_, i) => demoBpm(i * 0.1, 92))
    expect(Math.min(...values)).toBeGreaterThan(88)
    expect(Math.max(...values)).toBeLessThan(96)
    expect(new Set(values.map(Math.round)).size).toBeGreaterThan(2)
    const wave = demoWave(5, 103)
    expect(wave).toHaveLength(180)
    expect(Math.max(...wave)).toBeLessThanOrEqual(1)
    expect(Math.min(...wave)).toBeGreaterThanOrEqual(-1)
  })
})
