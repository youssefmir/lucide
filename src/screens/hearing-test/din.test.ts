// The first four tests are copied from Pulsar (Health-Monitoring-Software,
// src/selftests/logic.test.ts:95-131), which tests the same digits-in-noise logic
// (Smits, Kapteyn and Houtgast 2004). The demo-mode tests are new.
import { describe, expect, it } from 'vitest'
import { answer, DIGITS, DIN, DIN_DEMO_TRIALS, dinDone, srt, startDin, triplet, voiceVolume } from './din'

/** A repeatable random sequence. */
function seeded(seed = 7) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

describe('hearing test', () => {
  it('plays three different one-syllable digits', () => {
    const random = seeded(2)
    for (let i = 0; i < 50; i++) {
      const t = triplet(random)
      expect(new Set(t).size).toBe(3)
      for (const d of t) expect(DIGITS).toContain(d)
    }
  })

  it('steps 2 dB down after a right answer and up after a wrong one, and averages the last 21', () => {
    let s = startDin()
    s = answer(s, true)
    expect(s.snrs).toEqual([0, -2])
    s = answer(s, false)
    expect(s.snrs[2]).toBe(0)
    let all = startDin()
    for (let i = 0; i < DIN.trials; i++) all = answer(all, i % 2 === 0)
    expect(dinDone(all)).toBe(true)
    expect(srt(all)).toBeCloseTo(-1, 0)
  })

  it('scores only playable speech levels and gets quieter immediately after a correct response at the ceiling', () => {
    let state = startDin()
    for (let i = 0; i < DIN.trials; i++) state = answer(state, false)
    const peak = state.snrs.at(-1)!
    expect(peak).toBeCloseTo(20 * Math.log10(1 / 0.3))
    expect(srt(state)).toBeLessThanOrEqual(Number(peak.toFixed(1)))
    expect(voiceVolume(answer(state, true).snrs.at(-1)!)).toBeLessThan(1)
  })

  it('keeps the voice between silent and full volume', () => {
    expect(voiceVolume(0)).toBeCloseTo(0.3)
    expect(voiceVolume(30)).toBe(1)
    expect(voiceVolume(-20)).toBeCloseTo(0.03)
  })
})

describe('hearing test, full and demo lengths', () => {
  it('runs 24 triplets and scores presentations 5 to 25', () => {
    let s = startDin()
    for (let i = 0; i < DIN.trials - 1; i++) s = answer(s, true)
    expect(dinDone(s)).toBe(false)
    s = answer(s, true)
    expect(dinDone(s)).toBe(true)
    expect(s.snrs).toHaveLength(25)
    // Presentations 5 to 25 of an all-right run: -8, -10, ..., -48 dB; their mean is -28 dB.
    expect(srt(s)).toBe(-28)
  })

  it('stops the demo after 8 triplets and scores presentations 5 to 9', () => {
    let s = startDin()
    for (let i = 0; i < DIN_DEMO_TRIALS - 1; i++) s = answer(s, true)
    expect(dinDone(s, DIN_DEMO_TRIALS)).toBe(false)
    s = answer(s, false)
    expect(dinDone(s, DIN_DEMO_TRIALS)).toBe(true)
    // Ratios: 0, -2, -4, -6, -8, -10, -12, -14, then -12 after the wrong answer.
    expect(s.snrs).toEqual([0, -2, -4, -6, -8, -10, -12, -14, -12])
    expect(srt(s, DIN_DEMO_TRIALS)).toBe(-11.2)
  })

  it('settles near the level where half of the triplets are right', () => {
    // A listener who gets every triplet right above -9 dB and every one below it wrong.
    let s = startDin()
    for (let i = 0; i < DIN.trials; i++) s = answer(s, s.snrs.at(-1)! > -9)
    expect(srt(s)).toBeGreaterThanOrEqual(-10)
    expect(srt(s)).toBeLessThanOrEqual(-8)
  })
})
