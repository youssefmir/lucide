// The shape of watch-summary.json, shared by the script that writes it
// (scripts/watch/build-watch-summary.ts), the server that serves it (server/members.ts)
// and the watch screen that draws it (src/screens/watch/). Types only: no runtime code,
// so the browser bundle can import it.

/** Thryve's daily data type IDs (data/thryve/README.md). The live Thryve API uses the same IDs. */
export interface ThryveDataTypes {
  steps: 1000
  sleepDuration: 2000
  vo2max: 3030
}

export type Sex = 'female' | 'male'

/** One member in the list behind GET /api/members. */
export interface MemberListItem {
  id: string
  sex: Sex
  /** Ten-year band, for example "50-59". */
  ageBand: string
  /** The connected wearable: Garmin, Fitbit, Apple or Withings. */
  source: string
}

export interface StepsSummary {
  /** Mean daily steps over every day of the year with a step count. */
  mean: number | null
  /** Days of the year with a step count. */
  days: number
  /**
   * Mean daily steps over the 90 calendar days that end on the member's last day with a step
   * count. This is the figure the `inactivity` lever reads.
   */
  last90: { mean: number; days: number; from: string; to: string } | null
}

export interface SleepSummary {
  /** Mean minutes asleep per night. */
  meanMinutes: number | null
  /** Nights with a sleep duration. */
  nights: number
  /** Nights of 6 hours (360 minutes) or less, the short sleep of Sabia 2021. */
  shortNights: number
}

/** One member in watch-summary.json. */
export interface MemberSummary extends MemberListItem {
  /** Days of the year with at least one daily value, any data type. */
  daysWithData: number
  /** Mean daily steps for each week of `weekStarts`; null for a week without step data. */
  weeklySteps: (number | null)[]
  /** Mean minutes asleep per night for each week of `weekStarts`; null for a week without sleep data. */
  weeklySleep: (number | null)[]
  steps: StepsSummary
  sleep: SleepSummary
  /** The latest VO2max estimate from the device, in ml/kg/min, if the device gives one. */
  vo2max: { value: number; day: string } | null
}

/** The whole file. */
export interface WatchSummary {
  version: 1
  year: number
  generatedBy: string
  dataTypes: ThryveDataTypes
  /** The Monday of each week that touches the year; the first one can fall in the year before. */
  weekStarts: string[]
  members: MemberSummary[]
}

/** The answer of GET /api/members/:id: the member's summary, with the calendar it needs. */
export interface MemberDetail extends MemberSummary {
  year: number
  weekStarts: string[]
}
