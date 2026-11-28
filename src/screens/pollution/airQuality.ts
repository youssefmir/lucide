/**
 * Air quality where the member lives, from Open-Meteo, called from the browser:
 * - place search: the geocoding API, limited to France (a name or a postcode can match several places);
 * - hourly PM2.5 for the last 12 months plus today: the Air Quality API (CAMS Europe, 0.1° grid).
 *
 * Only a town centre, or a position rounded to 0.1°, leaves the device (docs/FACTS.md, section 12:
 * Open-Meteo keeps its server logs, which can hold coordinates, for 90 days).
 * If the live call fails, the saved Paris sample takes over, so the demo never breaks.
 */
import parisSample from './paris-sample.json'
import {
  AIR_QUALITY_URL,
  COUNTRY_CODE,
  GEOCODING_URL,
  LOCATION_STEP_DEG,
  PLACES_COUNT,
  REQUEST_TIMEOUT_MS,
  TIMEZONE,
} from './constants'
import { aboveDailyGuideline, round1 } from './rules'

export interface Place {
  /** A stable key: the GeoNames id, or "here" for the browser position. */
  id: string
  name: string
  /** Department and region, to tell places with the same name apart. */
  detail: string
  /** The postcode the member typed, when it belongs to this place. */
  postcode?: string
  latitude: number
  longitude: number
}

/** The 12-month mean covers the days from `start` to the day before `today`; `today` is shown on its own. */
export interface Period {
  start: string
  today: string
}

export interface DayMean {
  /** Local date in Europe/Paris, YYYY-MM-DD. */
  date: string
  /** Mean PM2.5 of the day's hourly values, in µg/m³. */
  mean: number
  /** How many hourly values the mean is made of. */
  hours: number
}

export interface Pm25Summary {
  /** Mean PM2.5 over the 12 months before `today`, in µg/m³, every hour weighted the same. */
  annualMean: number | null
  /** Mean PM2.5 of `today`, in µg/m³ (the CAMS forecast fills the hours still to come). */
  todayMean: number | null
  /** Days of the 12 months whose mean was above the WHO 24-hour guideline. */
  daysAboveDaily: number
  /** Days of the 12 months with data. */
  daysCounted: number
  /** First and last day averaged. */
  from: string
  to: string
  today: string
}

export interface PollutionReading extends Pm25Summary {
  place: Place
  /** `live`: fetched just now from Open-Meteo. `sample`: the saved Paris sample, because the live call failed. */
  source: 'live' | 'sample'
  /** Why the live call failed, when `source` is `sample`. */
  fallbackReason?: string
  /** The CAMS grid cell the data come from, as the API returned it. */
  gridCell?: { latitude: number; longitude: number }
}

export interface RequestOptions {
  fetchFn?: (url: string, init: { signal: AbortSignal }) => Promise<Response>
  timeoutMs?: number
}

// --- Places --------------------------------------------------------------------------------

export function geocodingUrl(query: string): string {
  return `${GEOCODING_URL}?name=${encodeURIComponent(query.trim())}&countryCode=${COUNTRY_CODE}&count=${PLACES_COUNT}`
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined
}

function number(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/** Reads the geocoding response. `query` is what the member typed, to show the postcode they meant. */
export function parsePlaces(json: unknown, query = ''): Place[] {
  const results = (json as { results?: unknown } | null | undefined)?.results
  if (!Array.isArray(results)) return []
  const typed = query.trim()
  const postcode = /^\d{5}$/.test(typed) ? typed : undefined
  return results.flatMap((result: Record<string, unknown> | null): Place[] => {
    if (!result || typeof result !== 'object') return []
    const name = text(result.name)
    const latitude = number(result.latitude)
    const longitude = number(result.longitude)
    if (!name || latitude === undefined || longitude === undefined) return []
    const admins = [text(result.admin2), text(result.admin1)].filter((a): a is string => !!a && a !== name)
    const postcodes = Array.isArray(result.postcodes) ? result.postcodes : []
    const place: Place = {
      id: String(result.id ?? `${latitude},${longitude}`),
      name,
      detail: [...new Set(admins)].join(', '),
      latitude,
      longitude,
    }
    if (postcode && postcodes.includes(postcode)) place.postcode = postcode
    return [place]
  })
}

export async function searchPlaces(query: string, options: RequestOptions = {}): Promise<Place[]> {
  return parsePlaces(await getJson(geocodingUrl(query), options), query)
}

/** Rounds a coordinate to the grid step (0.1° by default), with no floating-point tail. */
export function roundToStep(value: number, step = LOCATION_STEP_DEG): number {
  const decimals = Math.max(0, Math.round(-Math.log10(step)))
  const rounded = Number((Math.round(value / step) * step).toFixed(decimals))
  return rounded === 0 ? 0 : rounded
}

/** The browser position, rounded before it is used anywhere. */
export function placeNearby(latitude: number, longitude: number): Place {
  const lat = roundToStep(latitude)
  const lon = roundToStep(longitude)
  const ns = `${Math.abs(lat).toFixed(1)}° ${lat >= 0 ? 'N' : 'S'}`
  const ew = `${Math.abs(lon).toFixed(1)}° ${lon >= 0 ? 'E' : 'W'}`
  return { id: 'here', name: 'Near you', detail: `${ns}, ${ew}`, latitude: lat, longitude: lon }
}

/** Asks the browser for a coarse position (no GPS needed) and rounds it. */
export function locate(timeoutMs = REQUEST_TIMEOUT_MS): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Location is not available in this browser.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(placeNearby(position.coords.latitude, position.coords.longitude)),
      (error) =>
        reject(
          new Error(
            error.code === error.PERMISSION_DENIED
              ? 'Location access was turned down.'
              : 'Your location could not be found.',
          ),
        ),
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 60 * 60 * 1000 },
    )
  })
}

// --- Dates -----------------------------------------------------------------------------------

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function parseDate(date: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) throw new Error(`Not a YYYY-MM-DD date: ${date}`)
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
}

/** The calendar date (YYYY-MM-DD) of an instant in a time zone. */
export function dateIn(timeZone: string, instant: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant)
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function addDays(date: string, days: number): string {
  const { year, month, day } = parseDate(date)
  const next = new Date(Date.UTC(year, month - 1, day + days))
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`
}

/** The same calendar day one year earlier (29 February becomes 28 February). */
export function oneYearBefore(date: string): string {
  const { year, month, day } = parseDate(date)
  const lastDay = new Date(Date.UTC(year - 1, month, 0)).getUTCDate()
  return `${year - 1}-${pad(month)}-${pad(Math.min(day, lastDay))}`
}

export function lastTwelveMonths(today: string): Period {
  return { start: oneYearBefore(today), today }
}

/** "28 Nov 2026", for the copy. */
export function formatDay(date: string): string {
  const { year, month, day } = parseDate(date)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${day} ${months[month - 1]} ${year}`
}

// --- PM2.5 -----------------------------------------------------------------------------------

/** `past_days` stops at 92, so the 12 months are asked with `start_date` and `end_date`. */
export function airQualityUrl(place: Pick<Place, 'latitude' | 'longitude'>, period: Period): string {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    hourly: 'pm2_5',
    start_date: period.start,
    end_date: period.today,
    timezone: TIMEZONE,
  })
  return `${AIR_QUALITY_URL}?${params}`
}

/** Daily means of the hourly PM2.5 in an Air Quality API response. Hours without a value are skipped. */
export function dailyMeans(json: unknown): DayMean[] {
  const hourly = (json as { hourly?: { time?: unknown; pm2_5?: unknown } } | null | undefined)?.hourly
  const times = hourly?.time
  const values = hourly?.pm2_5
  if (!Array.isArray(times) || !Array.isArray(values)) throw new Error('The response has no hourly PM2.5.')
  const days = new Map<string, { sum: number; hours: number }>()
  times.forEach((time: unknown, i) => {
    const value = number(values[i])
    if (typeof time !== 'string' || value === undefined) return
    const date = time.slice(0, 10)
    const day = days.get(date) ?? { sum: 0, hours: 0 }
    day.sum += value
    day.hours += 1
    days.set(date, day)
  })
  return [...days]
    .map(([date, { sum, hours }]) => ({ date, mean: sum / hours, hours }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function summarize(days: DayMean[], period: Period): Pm25Summary {
  const past = days.filter((d) => d.date >= period.start && d.date < period.today)
  const hours = past.reduce((total, d) => total + d.hours, 0)
  const sum = past.reduce((total, d) => total + d.mean * d.hours, 0)
  const today = days.find((d) => d.date === period.today)
  return {
    annualMean: hours > 0 ? sum / hours : null,
    todayMean: today ? today.mean : null,
    daysAboveDaily: past.filter((d) => aboveDailyGuideline(d.mean)).length,
    daysCounted: past.length,
    from: past[0]?.date ?? period.start,
    to: past[past.length - 1]?.date ?? period.start,
    today: period.today,
  }
}

function gridCellOf(json: unknown): PollutionReading['gridCell'] {
  const body = json as { latitude?: unknown; longitude?: unknown } | null | undefined
  const latitude = number(body?.latitude)
  const longitude = number(body?.longitude)
  return latitude === undefined || longitude === undefined
    ? undefined
    : { latitude: roundToStep(latitude, 0.001), longitude: roundToStep(longitude, 0.001) }
}

/** 12 months of PM2.5 at a place. Never throws: if the live call fails, it returns the Paris sample. */
export async function loadReading(
  place: Place,
  options: RequestOptions & { now?: Date } = {},
): Promise<PollutionReading> {
  const period = lastTwelveMonths(dateIn(TIMEZONE, options.now ?? new Date()))
  try {
    const json = await getJson(airQualityUrl(place, period), options)
    const summary = summarize(dailyMeans(json), period)
    if (summary.annualMean === null) throw new Error('No PM2.5 values for the last 12 months.')
    const reading: PollutionReading = { ...summary, place, source: 'live' }
    const gridCell = gridCellOf(json)
    if (gridCell) reading.gridCell = gridCell
    return reading
  } catch (error) {
    return sampleReading(describeError(error))
  }
}

// --- Offline sample --------------------------------------------------------------------------

interface Sample {
  place: Place
  gridCell: { latitude: number; longitude: number }
  fetchedOn: string
  days: DayMean[]
}

/** Checks the shape of the saved sample (./paris-sample.json) and expands it into daily means. */
export function parseSample(raw: unknown): Sample {
  const file = raw as {
    place?: Place
    gridCell?: { latitude: number; longitude: number }
    fetchedOn?: unknown
    firstDay?: unknown
    hoursPerDay?: unknown
    dailyMeanPm25?: unknown
  }
  const { place, gridCell, fetchedOn, firstDay, hoursPerDay, dailyMeanPm25 } = file
  if (
    !place ||
    !gridCell ||
    typeof fetchedOn !== 'string' ||
    typeof firstDay !== 'string' ||
    typeof hoursPerDay !== 'number' ||
    !Array.isArray(dailyMeanPm25) ||
    !dailyMeanPm25.every((v) => typeof v === 'number')
  ) {
    throw new Error('The saved air-quality sample is malformed.')
  }
  const days = (dailyMeanPm25 as number[]).map((mean, i) => ({
    date: addDays(firstDay, i),
    mean,
    hours: hoursPerDay,
  }))
  return { place, gridCell, fetchedOn, days }
}

/** The saved Paris sample, summarized as if its fetch day were today. */
export function sampleReading(reason?: string): PollutionReading {
  const sample = parseSample(parisSample)
  const reading: PollutionReading = {
    ...summarize(sample.days, lastTwelveMonths(sample.fetchedOn)),
    place: sample.place,
    source: 'sample',
    gridCell: sample.gridCell,
  }
  if (reason) reading.fallbackReason = reason
  return reading
}

// --- Check-up state --------------------------------------------------------------------------

/** `pm25Place` in the check-up when the saved Paris sample stands in for live data. */
export const SAMPLE_PLACE = 'Paris (saved sample)'

/** `pm25Place` in the check-up for the browser position. */
export const NEARBY_PLACE = 'your location'

/** What the check-up keeps of a reading (`results.pm25Mean`, `pm25Today`, `pm25Place`), at screen precision. */
export function checkupResults(reading: PollutionReading): { pm25Mean?: number; pm25Today?: number; pm25Place: string } {
  return {
    pm25Mean: reading.annualMean === null ? undefined : round1(reading.annualMean),
    pm25Today: reading.todayMean === null ? undefined : round1(reading.todayMean),
    pm25Place:
      reading.source === 'sample' ? SAMPLE_PLACE : reading.place.id === 'here' ? NEARBY_PLACE : reading.place.name,
  }
}

/** A reading kept in the check-up, shown again when the member comes back after a reload. */
export interface SavedAir {
  mean: number
  today?: number
  place: string
  sample: boolean
}

export function savedAir(results: { pm25Mean?: number; pm25Today?: number; pm25Place?: string }): SavedAir | undefined {
  const { pm25Mean, pm25Today, pm25Place = '' } = results
  if (pm25Mean === undefined || !Number.isFinite(pm25Mean)) return undefined
  return { mean: pm25Mean, today: pm25Today, place: pm25Place, sample: pm25Place === SAMPLE_PLACE }
}

// --- HTTP ------------------------------------------------------------------------------------

async function getJson(url: string, { fetchFn, timeoutMs = REQUEST_TIMEOUT_MS }: RequestOptions): Promise<unknown> {
  const doFetch = fetchFn ?? ((input: string, init: { signal: AbortSignal }) => fetch(input, init))
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await doFetch(url, { signal: controller.signal })
    const body: unknown = await response.json().catch(() => undefined)
    if (!response.ok) {
      const reason = (body as { reason?: unknown } | undefined)?.reason
      throw new Error(typeof reason === 'string' ? reason : `HTTP ${response.status}`)
    }
    return body
  } finally {
    clearTimeout(timer)
  }
}

/** A short reason for the fallback notice and the raw result. */
export function describeError(error: unknown): string {
  if (error instanceof Error && error.name === 'AbortError') return 'The air-quality service took too long to answer.'
  if (error instanceof TypeError) return 'The air-quality service could not be reached.'
  return error instanceof Error ? error.message : String(error)
}
