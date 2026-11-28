import { describe, expect, it } from 'vitest'
import { checkupResults, placeNearby, sampleReading, savedAir, SAMPLE_PLACE, type PollutionReading } from './airQuality'
import { meterScale } from './rules'
import { airView, COPY, savedAirView } from './view'

const live: PollutionReading = {
  annualMean: 10.186,
  todayMean: 22.52,
  daysAboveDaily: 60,
  daysCounted: 365,
  from: '2025-11-28',
  to: '2026-11-27',
  today: '2026-11-28',
  place: { id: '2986082', name: 'Paris 11 Popincourt', detail: 'Paris Department, Île-de-France Region', postcode: '75011', latitude: 48.8574, longitude: 2.3795 },
  source: 'live',
}

describe('airView', () => {
  it('says the 12-month mean against the WHO guideline, as docs/FACTS.md words it', () => {
    const view = airView(live)
    expect(view.placeLabel).toBe('Paris 11 Popincourt · 75011')
    expect(view.mean).toBe(10.2)
    expect(view.meanLine).toBe(
      "Fine particles (PM2.5), average of the last 12 months. That's more than twice the WHO guideline of 5 µg/m³.",
    )
    expect(view.todayLine).toBe('Today: 22.5 µg/m³, above the WHO 24-hour guideline of 15 µg/m³.')
    expect(view.daysLine).toBe(
      'On 60 days in the last 12 months, the daily average was above 15 µg/m³. The WHO guideline allows 3 to 4 a year.',
    )
    expect(view.gridLine).toBe('This is the background level over an 11 km square around Paris 11 Popincourt. Your own street can differ.')
    expect(view.notice).toBeUndefined()
  })

  it('handles clean air and quiet days', () => {
    const view = airView({ ...live, annualMean: 4.2, todayMean: 6, daysAboveDaily: 0 })
    expect(view.meanLine).toContain("That's within the WHO guideline of 5 µg/m³.")
    expect(view.todayLine).toBe('Today: 6.0 µg/m³, within the WHO 24-hour guideline of 15 µg/m³.')
    expect(view.daysLine).toBe('The daily average stayed within 15 µg/m³ all year.')
    expect(airView({ ...live, daysAboveDaily: 1 }).daysLine).toMatch(/^On 1 day in/)
    expect(airView({ ...live, todayMean: null }).todayLine).toBeUndefined()
  })

  it('names the rounded position, never an address', () => {
    const view = airView({ ...live, place: placeNearby(48.85341, 2.3488) })
    expect(view.placeLabel).toBe('Near you · 48.9° N, 2.3° E')
    expect(view.gridLine).toContain('around your position.')
  })

  it('says so when the saved Paris sample stands in', () => {
    const view = airView(sampleReading('offline'))
    expect(view.placeLabel).toBe('Paris · saved sample')
    expect(view.notice).toBe(
      "We couldn't reach the air-quality service, so this is a saved sample for Paris, from 28 Nov 2025 to 28 Nov 2026.",
    )
    expect(view.todayLine).toMatch(/^On 28 Nov 2026: /)
  })
})

describe('check-up results', () => {
  it('keeps the means at screen precision and the place name', () => {
    expect(checkupResults(live)).toEqual({ pm25Mean: 10.2, pm25Today: 22.5, pm25Place: 'Paris 11 Popincourt' })
    expect(checkupResults({ ...live, place: placeNearby(45.76, 4.84) }).pm25Place).toBe('your location')
    expect(checkupResults(sampleReading()).pm25Place).toBe(SAMPLE_PLACE)
    expect(checkupResults({ ...live, todayMean: null }).pm25Today).toBeUndefined()
  })

  it('shows a saved reading again after a reload', () => {
    expect(savedAir({})).toBeUndefined()
    const saved = savedAir(checkupResults(sampleReading()))
    expect(saved).toMatchObject({ place: SAMPLE_PLACE, sample: true })
    const view = savedAirView(saved!)
    expect(view.placeLabel).toBe('Paris · saved sample')
    expect(view.notice).toBeDefined()
    const city = savedAirView(savedAir(checkupResults(live))!)
    expect(city).toMatchObject({ placeLabel: 'Paris 11 Popincourt', mean: 10.2 })
    expect(city.todayLine).toBe('On the day of the check: 22.5 µg/m³, above the WHO 24-hour guideline of 15 µg/m³.')
  })
})

describe('meter', () => {
  it('runs to 3 times the guideline, or further for a higher mean', () => {
    const paris = meterScale(10.2, 5)
    expect(paris.max).toBe(15)
    expect(paris.fill).toBeCloseTo(0.68, 10)
    expect(paris.mark).toBeCloseTo(1 / 3, 10)
    expect(meterScale(25, 5).max).toBe(30)
    expect(meterScale(4, 5).max).toBe(15)
    expect(meterScale(40, 5).fill).toBeLessThan(1)
  })
})

describe('copy', () => {
  it('follows docs/COPY.md: no dashes, short sentences, three real tips', () => {
    const texts = [COPY.share, COPY.why, COPY.privacy, ...COPY.tips, airView(live).meanLine, airView(live).daysLine ?? '']
    for (const text of texts) {
      expect(text).not.toMatch(/[–—]/)
      for (const sentence of text.split(/(?<=[.?!])\s+/)) expect(sentence.split(/\s+/).length).toBeLessThanOrEqual(25)
    }
    expect(COPY.share).toBe('2.6 % of dementia cases are linked to air pollution.')
    expect(COPY.tips).toHaveLength(3)
  })
})
