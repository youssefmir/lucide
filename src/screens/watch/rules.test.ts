import { describe, expect, it } from 'vitest'
import { COPY, formatDay, formatHours, formatInt, percent } from './copy'
import { inactivityStatus, shortNightPercent, stepsBand, stepsToNextDose, STEPS_STUDY } from './rules'

describe('the inactivity lever', () => {
  it('is orange below 3,826 steps a day and green from 3,826', () => {
    expect(inactivityStatus(3_003)).toBe('orange')
    expect(inactivityStatus(3_825)).toBe('orange')
    expect(inactivityStatus(3_826)).toBe('green')
    expect(inactivityStatus(13_077)).toBe('green')
  })

  it('stays unknown without step data', () => {
    expect(inactivityStatus(null)).toBe('unknown')
    expect(inactivityStatus(undefined)).toBe('unknown')
    expect(inactivityStatus(Number.NaN)).toBe('unknown')
  })

  it('is labelled optimal from 9,826 steps a day', () => {
    expect(stepsBand(3_825)).toBe('below-minimal')
    expect(stepsBand(3_826)).toBe('minimal')
    expect(stepsBand(9_825)).toBe('minimal')
    expect(stepsBand(9_826)).toBe('optimal')
  })

  it('counts the steps a day still missing to the next dose, rounded to 10', () => {
    expect(stepsToNextDose(3_003)).toBe(820)
    expect(stepsToNextDose(7_109)).toBe(2_720)
    expect(stepsToNextDose(3_825)).toBe(10)
    expect(stepsToNextDose(13_077)).toBeNull()
    expect(stepsToNextDose(null)).toBeNull()
  })

  it('uses the doses of del Pozo Cruz 2022 (docs/FACTS.md, section 4)', () => {
    expect(STEPS_STUDY.minimal).toEqual({ steps: 3_826, lowerRiskPercent: 25 })
    expect(STEPS_STUDY.optimal).toEqual({ steps: 9_826, lowerRiskPercent: 51 })
  })
})

describe('short nights', () => {
  it('gives the share of nights of 6 hours or less, in whole percent', () => {
    expect(shortNightPercent({ nights: 251, shortNights: 105 })).toBe(42)
    expect(shortNightPercent({ nights: 0, shortNights: 0 })).toBeNull()
  })
})

describe('copy', () => {
  it('formats numbers, hours, percentages and days', () => {
    expect(formatInt(78_430)).toBe('78,430')
    expect(formatHours(364)).toBe('6.1')
    expect(percent(25)).toBe('25 %')
    expect(formatDay('2025-10-03')).toBe('3 Oct')
    expect(formatDay('2025-12-31', true)).toBe('31 Dec 2025')
  })

  it('describes a member without a dash', () => {
    expect(COPY.member({ id: 'U0211', sex: 'male', ageBand: '50-59', source: 'Garmin' })).toBe('Man, 50 to 59 · Garmin')
  })

  it('gives each band its steps, with the gap to the next dose', () => {
    expect(COPY.todo('below-minimal', 820)[0]).toEqual({
      title: 'Walk 3,826 steps a day',
      text: "That's about 820 more than you walk now.",
    })
    expect(COPY.todo('optimal', null)).toHaveLength(2)
    expect(COPY.todo('unknown', null)[0].title).toBe('Wear your watch every day')
  })

  it('keeps every sentence under 25 words and avoids dashes (docs/COPY.md)', () => {
    const texts = [
      COPY.lede,
      COPY.stepsSource,
      COPY.sleepSource,
      COPY.leverShare,
      COPY.noDoctor,
      ...(['below-minimal', 'minimal', 'optimal', 'unknown'] as const).flatMap((band) =>
        COPY.todo(band, 1_000).flatMap((step) => [step.title, step.text]),
      ),
    ]
    for (const text of texts) {
      expect(text).not.toMatch(/[–—]/)
      for (const sentence of text.split(/(?<=[.!?])\s+/)) {
        expect(sentence.split(/\s+/).length, sentence).toBeLessThanOrEqual(25)
      }
    }
  })
})
