/**
 * What the air pollution card says, built from a reading. Copy follows docs/COPY.md.
 * Figures: docs/FACTS.md, sections 1 (the 2.6 % share) and 12 (WHO 2021, the 11 km grid).
 */
import { getLever } from '../../levers'
import { formatDay, type PollutionReading, type SavedAir } from './airQuality'
import { GRID_KM, WHO_24H_DAYS_ALLOWED, WHO_PM25_24H, WHO_PM25_ANNUAL } from './constants'
import { aboveDailyGuideline, comparedWith, round1 } from './rules'

/** "2.6 %", one decimal as in the Lancet table, with a no-break space. */
function formatShare(share: number): string {
  return `${share.toFixed(1)} %`
}

const UNIT = 'µg/m³'

export const COPY = {
  label: 'Air pollution',
  question: 'Where do you live?',
  share: `${formatShare(getLever('pollution').share)} of dementia cases are linked to air pollution.`,
  why: 'We look at fine particles (PM2.5) where you live, over the last 12 months.',
  inputLabel: 'Town or postcode',
  placeholder: 'Lyon or 75011',
  search: 'Check the air',
  locate: 'Use current location',
  privacy: `We only send a town centre, or your position rounded to about ${GRID_KM} km.`,
  empty: 'Type a town or a postcode first.',
  noMatch: (typed: string) => `No place in France matches "${typed}". Try a postcode.`,
  typeInstead: 'Type your town instead.',
  searching: 'Looking for the place…',
  locating: 'Finding your position…',
  loading: (where: string) => `Getting 12 months of air data for ${where}…`,
  pick: 'Several places match. Pick yours:',
  searchAgain: 'Search again',
  change: 'Change place',
  unit: UNIT,
  tipsTitle: 'Three ways to cut your exposure',
  tips: [
    'Check the air quality before you exercise outdoors.',
    'Keep away from busy roads on high-pollution days.',
    'Air your home when traffic is light.',
  ],
  credit: 'Data',
} as const

export interface AirView {
  /** Above the number: the place, or the saved sample. */
  placeLabel: string
  /** The 12-month mean, at screen precision: "10.2". */
  mean: number
  meanLine: string
  todayLine?: string
  daysLine?: string
  gridLine: string
  /** Shown above everything when the saved Paris sample stands in for live data. */
  notice?: string
}

function meanLine(mean: number): string {
  return `Fine particles (PM2.5), average of the last 12 months. That's ${comparedWith(mean, WHO_PM25_ANNUAL)} the WHO guideline of ${WHO_PM25_ANNUAL} ${UNIT}.`
}

function dayLine(label: string, mean: number): string {
  const side = aboveDailyGuideline(mean) ? 'above' : 'within'
  return `${label}: ${round1(mean).toFixed(1)} ${UNIT}, ${side} the WHO 24-hour guideline of ${WHO_PM25_24H} ${UNIT}.`
}

function daysLine(days: number): string {
  if (days === 0) return `The daily average stayed within ${WHO_PM25_24H} ${UNIT} all year.`
  const count = days === 1 ? '1 day' : `${days} days`
  return `On ${count} in the last 12 months, the daily average was above ${WHO_PM25_24H} ${UNIT}. The WHO guideline allows ${WHO_24H_DAYS_ALLOWED} a year.`
}

function gridLine(where: string): string {
  return `This is the background level over an ${GRID_KM} km square around ${where}. Your own street can differ.`
}

export function airView(reading: PollutionReading): AirView {
  const mean = round1(reading.annualMean ?? Number.NaN)
  const nearby = reading.place.id === 'here'
  const view: AirView = {
    placeLabel: [reading.place.name, nearby ? reading.place.detail : reading.place.postcode].filter(Boolean).join(' · '),
    mean,
    meanLine: meanLine(mean),
    daysLine: daysLine(reading.daysAboveDaily),
    gridLine: gridLine(nearby ? 'your position' : reading.place.name),
  }
  if (reading.todayMean !== null) {
    view.todayLine = dayLine(reading.source === 'live' ? 'Today' : `On ${formatDay(reading.today)}`, reading.todayMean)
  }
  if (reading.source === 'sample') {
    view.placeLabel = 'Paris · saved sample'
    view.notice = `We couldn't reach the air-quality service, so this is a saved sample for Paris, from ${formatDay(reading.from)} to ${formatDay(reading.today)}.`
  }
  return view
}

/** After a reload, the check-up only keeps the means and the place. */
export function savedAirView(saved: SavedAir): AirView {
  const view: AirView = {
    placeLabel: saved.sample ? 'Paris · saved sample' : saved.place,
    mean: round1(saved.mean),
    meanLine: meanLine(saved.mean),
    gridLine: gridLine(saved.sample ? 'Paris' : saved.place),
  }
  if (saved.today !== undefined) view.todayLine = dayLine('On the day of the check', saved.today)
  if (saved.sample) view.notice = 'This is the saved sample for Paris, used when the air-quality service was out of reach.'
  return view
}
