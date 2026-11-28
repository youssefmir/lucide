import { describe, expect, it, vi } from 'vitest'
import {
  addDays,
  airQualityUrl,
  dailyMeans,
  dateIn,
  describeError,
  formatDay,
  geocodingUrl,
  lastTwelveMonths,
  loadReading,
  oneYearBefore,
  parsePlaces,
  parseSample,
  placeNearby,
  roundToStep,
  sampleReading,
  searchPlaces,
  summarize,
} from './airQuality'
import type { Place } from './airQuality'
import parisSample from './paris-sample.json'
import { pollutionStatus } from './rules'

// Trimmed from real Open-Meteo geocoding answers (28 November 2026).
const PARIS_75011 = {
  results: [
    {
      id: 2988507,
      name: 'Paris',
      latitude: 48.85341,
      longitude: 2.3488,
      admin1: 'Île-de-France Region',
      admin2: 'Paris Department',
      postcodes: ['75001', '75020', '75011'],
    },
    {
      id: 2986082,
      name: 'Paris 11 Popincourt',
      latitude: 48.8574,
      longitude: 2.3795,
      admin1: 'Île-de-France Region',
      admin2: 'Paris Department',
      postcodes: ['75011', '75125 CEDEX 11'],
    },
  ],
}
const SAINT_DENIS = {
  results: [
    {
      id: 2980916,
      name: 'Saint-Denis',
      latitude: 48.93564,
      longitude: 2.35387,
      admin1: 'Île-de-France Region',
      admin2: 'Seine-Saint-Denis',
      postcodes: ['93200', '93210'],
    },
    {
      id: 2980923,
      name: 'Saint-Denis',
      latitude: 43.3599,
      longitude: 2.22015,
      admin1: 'Occitanie',
      admin2: 'Aude',
      postcodes: ['11310'],
    },
  ],
}
const NOTHING_FOUND = { generationtime_ms: 0.1 }

const PARIS: Place = {
  id: '2988507',
  name: 'Paris',
  detail: 'Paris Department, Île-de-France Region',
  latitude: 48.85341,
  longitude: 2.3488,
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

/** An Air Quality API answer with 24 hourly values per day, from `start` to `end`. */
function hourly(start: string, end: string, valueOn: (date: string, hour: number) => number | null) {
  const time: string[] = []
  const pm2_5: (number | null)[] = []
  for (let date = start; date <= end; date = addDays(date, 1)) {
    for (let hour = 0; hour < 24; hour++) {
      time.push(`${date}T${String(hour).padStart(2, '0')}:00`)
      pm2_5.push(valueOn(date, hour))
    }
  }
  return { latitude: 48.9, longitude: 2.3000011, hourly_units: { pm2_5: 'μg/m³' }, hourly: { time, pm2_5 } }
}

describe('place search', () => {
  it('asks Open-Meteo geocoding for places in France, 5 at most', () => {
    expect(geocodingUrl(' Saint-Denis ')).toBe(
      'https://geocoding-api.open-meteo.com/v1/search?name=Saint-Denis&countryCode=FR&count=5',
    )
    expect(geocodingUrl('Le Havre')).toContain('name=Le%20Havre&')
  })

  it('keeps every match, with the department to tell them apart', () => {
    const places = parsePlaces(SAINT_DENIS, 'Saint-Denis')
    expect(places.map((p) => `${p.name} (${p.detail})`)).toEqual([
      'Saint-Denis (Seine-Saint-Denis, Île-de-France Region)',
      'Saint-Denis (Aude, Occitanie)',
    ])
    expect(places[0]).toMatchObject({ id: '2980916', latitude: 48.93564, longitude: 2.35387 })
    expect(places[0]?.postcode).toBeUndefined()
  })

  it('shows the typed postcode on each place it belongs to', () => {
    const places = parsePlaces(PARIS_75011, '75011')
    expect(places.map((p) => [p.name, p.postcode])).toEqual([
      ['Paris', '75011'],
      ['Paris 11 Popincourt', '75011'],
    ])
  })

  it('returns no place when nothing matches, or when the answer is malformed', () => {
    expect(parsePlaces(NOTHING_FOUND, 'zzz')).toEqual([])
    expect(parsePlaces(null)).toEqual([])
    expect(parsePlaces({ results: [null, { name: 'No coordinates' }, { name: 'Lyon', latitude: 45.75, longitude: 4.85 }] })).toEqual([
      { id: '45.75,4.85', name: 'Lyon', detail: '', latitude: 45.75, longitude: 4.85 },
    ])
  })

  it('calls the API and reads its answer', async () => {
    const fetchFn = vi.fn(async () => json(SAINT_DENIS))
    const places = await searchPlaces('Saint-Denis', { fetchFn })
    expect(fetchFn).toHaveBeenCalledWith(geocodingUrl('Saint-Denis'), expect.objectContaining({ signal: expect.anything() }))
    expect(places).toHaveLength(2)
  })
})

describe('browser position', () => {
  it('is rounded to 0.1°, about one CAMS grid cell, before it is used', () => {
    expect(placeNearby(48.85341, 2.3488)).toEqual({
      id: 'here',
      name: 'Near you',
      detail: '48.9° N, 2.3° E',
      latitude: 48.9,
      longitude: 2.3,
    })
    expect(placeNearby(-21.11523, 55.53641)).toMatchObject({ latitude: -21.1, longitude: 55.5, detail: '21.1° S, 55.5° E' })
    expect(placeNearby(47.21, -1.5536)).toMatchObject({ detail: '47.2° N, 1.6° W' })
  })

  it('rounds without a floating-point tail', () => {
    expect(roundToStep(43.35)).toBe(43.4)
    expect(roundToStep(0.04)).toBe(0)
    expect(roundToStep(-0.04)).toBe(0)
    expect(roundToStep(2.3000011, 0.001)).toBe(2.3)
  })
})

describe('dates', () => {
  it('takes today in Paris time', () => {
    expect(dateIn('Europe/Paris', new Date('2026-11-27T23:30:00Z'))).toBe('2026-11-28')
    expect(dateIn('Europe/Paris', new Date('2026-07-01T22:30:00Z'))).toBe('2026-07-02')
    expect(dateIn('Europe/Paris', new Date('2026-07-01T21:30:00Z'))).toBe('2026-07-01')
  })

  it('covers the 12 months before today', () => {
    expect(lastTwelveMonths('2026-11-28')).toEqual({ start: '2025-11-28', today: '2026-11-28' })
    expect(oneYearBefore('2024-02-29')).toBe('2023-02-28')
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(formatDay('2026-11-28')).toBe('28 Nov 2026')
    expect(formatDay('2025-01-05')).toBe('5 Jan 2025')
  })
})

describe('air quality request', () => {
  it('asks hourly PM2.5 between two dates, in Paris time (past_days stops at 92)', () => {
    const url = new URL(airQualityUrl(PARIS, lastTwelveMonths('2026-11-28')))
    expect(`${url.origin}${url.pathname}`).toBe('https://air-quality-api.open-meteo.com/v1/air-quality')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      latitude: '48.85341',
      longitude: '2.3488',
      hourly: 'pm2_5',
      start_date: '2025-11-28',
      end_date: '2026-11-28',
      timezone: 'Europe/Paris',
    })
  })
})

describe('summary', () => {
  it('averages each day and skips the missing hours', () => {
    const answer = hourly('2026-01-01', '2026-01-02', (date, hour) =>
      date === '2026-01-01' ? (hour < 12 ? 10 : 20) : hour === 0 ? 30 : null,
    )
    expect(dailyMeans(answer)).toEqual([
      { date: '2026-01-01', mean: 15, hours: 24 },
      { date: '2026-01-02', mean: 30, hours: 1 },
    ])
  })

  it('refuses an answer without hourly PM2.5', () => {
    expect(() => dailyMeans({ error: true })).toThrow()
  })

  it('averages the 12 months before today, keeps today apart, and counts the days above 15 µg/m³', () => {
    const period = lastTwelveMonths('2026-11-28')
    const answer = hourly('2025-11-28', '2026-11-28', (date) =>
      date === '2026-11-28' ? 22 : date.startsWith('2026-01') ? 16 : 8,
    )
    const summary = summarize(dailyMeans(answer), period)
    expect(summary.daysCounted).toBe(365)
    expect(summary.daysAboveDaily).toBe(31)
    expect(summary.annualMean).toBeCloseTo((31 * 16 + 334 * 8) / 365, 10)
    expect(summary.todayMean).toBe(22)
    expect(summary).toMatchObject({ from: '2025-11-28', to: '2026-11-27', today: '2026-11-28' })
  })

  it('weights every hour the same', () => {
    const days = [
      { date: '2026-01-01', mean: 10, hours: 24 },
      { date: '2026-01-02', mean: 40, hours: 8 },
    ]
    expect(summarize(days, { start: '2026-01-01', today: '2026-01-03' }).annualMean).toBe(17.5)
  })

  it('has no annual mean without data', () => {
    expect(summarize([], lastTwelveMonths('2026-11-28'))).toMatchObject({ annualMean: null, todayMean: null, daysCounted: 0 })
  })
})

describe('loadReading', () => {
  const now = new Date('2026-11-28T10:00:00Z')

  it('returns live numbers for the place when Open-Meteo answers', async () => {
    const fetchFn = vi.fn(async () => json(hourly('2025-11-28', '2026-11-28', (date) => (date === '2026-11-28' ? 20 : 8))))
    const reading = await loadReading(PARIS, { fetchFn, now })
    expect(fetchFn).toHaveBeenCalledWith(airQualityUrl(PARIS, lastTwelveMonths('2026-11-28')), expect.anything())
    expect(reading).toMatchObject({
      source: 'live',
      place: PARIS,
      annualMean: 8,
      todayMean: 20,
      daysCounted: 365,
      daysAboveDaily: 0,
      gridCell: { latitude: 48.9, longitude: 2.3 },
    })
    expect(reading.fallbackReason).toBeUndefined()
  })

  it('falls back to the Paris sample without network, and says why', async () => {
    const fetchFn = vi.fn(async (): Promise<Response> => {
      throw new TypeError('Failed to fetch')
    })
    const reading = await loadReading({ ...PARIS, id: '1', name: 'Lyon' }, { fetchFn, now })
    expect(reading.source).toBe('sample')
    expect(reading.place.name).toBe('Paris')
    expect(reading.fallbackReason).toBe('The air-quality service could not be reached.')
  })

  it('falls back on an API error, with its reason', async () => {
    const fetchFn = vi.fn(async () => json({ error: true, reason: "Parameter 'start_date' is out of allowed range" }, 400))
    const reading = await loadReading(PARIS, { fetchFn, now })
    expect(reading.source).toBe('sample')
    expect(reading.fallbackReason).toBe("Parameter 'start_date' is out of allowed range")
  })

  it('falls back when the service is too slow', async () => {
    const fetchFn = (_url: string, { signal }: { signal: AbortSignal }) =>
      new Promise<Response>((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
      })
    const reading = await loadReading(PARIS, { fetchFn, now, timeoutMs: 5 })
    expect(reading.source).toBe('sample')
    expect(reading.fallbackReason).toBe('The air-quality service took too long to answer.')
  })

  it('falls back when the answer holds no value', async () => {
    const fetchFn = vi.fn(async () => json(hourly('2025-11-28', '2026-11-28', () => null)))
    const reading = await loadReading(PARIS, { fetchFn, now })
    expect(reading.source).toBe('sample')
    expect(reading.fallbackReason).toBe('No PM2.5 values for the last 12 months.')
  })
})

describe('Paris sample (offline fallback)', () => {
  it('holds one daily mean per day, from 12 months before its fetch day to the fetch day', () => {
    const sample = parseSample(parisSample)
    expect(sample.days).toHaveLength(366)
    expect(sample.days[0]?.date).toBe(oneYearBefore(sample.fetchedOn))
    expect(sample.days[sample.days.length - 1]?.date).toBe(sample.fetchedOn)
    expect(sample.place.name).toBe('Paris')
  })

  it('is above the WHO annual guideline, so Paris turns the lever orange', () => {
    const reading = sampleReading('offline')
    expect(reading).toMatchObject({ source: 'sample', fallbackReason: 'offline', daysCounted: 365, today: '2026-11-28' })
    expect(reading.annualMean).toBeGreaterThan(5)
    expect(reading.annualMean).toBeCloseTo(10.19, 1)
    expect(pollutionStatus(reading.annualMean)).toBe('orange')
  })

  it('rejects a malformed file', () => {
    expect(() => parseSample({ place: PARIS })).toThrow()
  })
})

describe('describeError', () => {
  it('gives a short reason for the fallback notice', () => {
    expect(describeError(new TypeError('Failed to fetch'))).toBe('The air-quality service could not be reached.')
    expect(describeError(new Error('HTTP 500'))).toBe('HTTP 500')
    expect(describeError('odd')).toBe('odd')
  })
})
