import { describe, expect, it } from 'vitest'
import {
  buildSummary,
  parseCsv,
  parseUsers,
  serializeSummary,
  summarizeMember,
  weekStarts,
  type UserRow,
} from './build-watch-summary.ts'

// A made-up member in the Thryve format (data/thryve/README.md). No row comes from the real files.
const USERS_CSV = [
  'user_id,gender,age_band,profile,profile_name,data_source,data_source_id,daily_data_types,first_day,last_day,days_with_data,daily_file,epoch_data_types,epoch_file',
  'U9001,female,50-59,1,"Made up, for the test",Garmin,2,1000 2000 3030,2025-01-01,2025-12-31,10,daily/U9001.csv,1000,epoch/U9001.csv',
  'U9002,male,60-69,0,Empty,Fitbit,1,1000,2025-01-01,2025-01-01,0,daily/U9002.csv,,epoch/U9002.csv',
].join('\r\n')

const row = (day: string, type: number, name: string, value: string | number) =>
  `${day},${type},${name},${value}`

const DAILY_CSV = [
  'day,data_type_id,data_type,value',
  row('2024-12-31', 1000, 'Steps', 99999), // outside 2025: ignored
  row('2025-01-01', 1000, 'Steps', 1000), // Wednesday, week of 30 Dec
  row('2025-01-01', 2000, 'SleepDuration', 300),
  row('2025-01-01', 2100, 'SleepStartTime', '2024-12-31T23:28:00'),
  row('2025-01-01', 3001, 'HeartRateResting', 60),
  row('2025-01-05', 1000, 'Steps', 3000), // Sunday, same week
  row('2025-01-05', 2000, 'SleepDuration', 420),
  row('2025-01-06', 1000, 'Steps', 5000), // Monday, next week
  row('2025-01-12', 2000, 'SleepDuration', 360), // exactly 6 hours: a short night
  row('2025-02-03', 3001, 'HeartRateResting', 58), // a day with data, but no steps
  row('2025-03-01', 3030, 'VO2max', 40.04),
  row('2025-03-02', 3030, 'VO2max', 41.26),
  row('2025-10-02', 1000, 'Steps', 7000), // one day before the 90-day window
  row('2025-10-03', 1000, 'Steps', 2000), // first day of the window
  row('2025-12-31', 1000, 'Steps', 4000), // last day with steps
  row('2025-12-31', 1000, 'Steps', 9000), // the same day again: the last row wins
].join('\n')

const user: UserRow = {
  id: 'U9001',
  sex: 'female',
  ageBand: '50-59',
  source: 'Garmin',
  dailyFile: 'daily/U9001.csv',
  daysWithData: 10,
}

describe('parseCsv', () => {
  it('keeps commas inside quotes, doubled quotes and CRLF line ends', () => {
    expect(parseCsv('a,"b, c",d\r\n"say ""hi""",,x\r\n')).toEqual([
      ['a', 'b, c', 'd'],
      ['say "hi"', '', 'x'],
    ])
  })

  it('splits unquoted text line by line', () => {
    expect(parseCsv('a,b\n1,2\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })
})

describe('parseUsers', () => {
  it('reads the columns the summary needs', () => {
    expect(parseUsers(USERS_CSV)).toEqual([
      user,
      { id: 'U9002', sex: 'male', ageBand: '60-69', source: 'Fitbit', dailyFile: 'daily/U9002.csv', daysWithData: 0 },
    ])
  })
})

describe('weekStarts', () => {
  it('lists the 53 Mondays of the weeks that touch 2025', () => {
    const weeks = weekStarts(2025)
    expect(weeks).toHaveLength(53)
    expect(weeks[0]).toBe('2024-12-30')
    expect(weeks[1]).toBe('2025-01-06')
    expect(weeks.at(-1)).toBe('2025-12-29')
    for (const day of weeks) expect(new Date(`${day}T00:00:00Z`).getUTCDay()).toBe(1)
  })
})

describe('summarizeMember', () => {
  const summary = summarizeMember(user, DAILY_CSV, 2025)
  const weeks = weekStarts(2025)
  const week = (monday: string) => weeks.indexOf(monday)

  it('copies who the member is', () => {
    expect(summary).toMatchObject({ id: 'U9001', sex: 'female', ageBand: '50-59', source: 'Garmin' })
  })

  it('counts the days of 2025 with any daily value', () => {
    expect(summary.daysWithData).toBe(10)
  })

  it('averages steps and sleep per Monday-to-Sunday week, with null for empty weeks', () => {
    expect(summary.weeklySteps).toHaveLength(53)
    expect(summary.weeklySteps[week('2024-12-30')]).toBe(2000) // (1000 + 3000) / 2
    expect(summary.weeklySteps[week('2025-01-06')]).toBe(5000)
    expect(summary.weeklySteps[week('2025-09-29')]).toBe(4500) // (7000 + 2000) / 2
    expect(summary.weeklySteps[week('2025-12-29')]).toBe(9000)
    expect(summary.weeklySteps.filter((v) => v !== null)).toHaveLength(4)

    expect(summary.weeklySleep[week('2024-12-30')]).toBe(360) // (300 + 420) / 2
    expect(summary.weeklySleep[week('2025-01-06')]).toBe(360)
    expect(summary.weeklySleep.filter((v) => v !== null)).toHaveLength(2)
  })

  it('gives the mean daily steps over the year and over the last 90 days of data', () => {
    // (1000 + 3000 + 5000 + 7000 + 2000 + 9000) / 6
    expect(summary.steps).toEqual({
      mean: 4500,
      days: 6,
      last90: { mean: 5500, days: 2, from: '2025-10-03', to: '2025-12-31' },
    })
  })

  it('counts the nights of 6 hours or less', () => {
    expect(summary.sleep).toEqual({ meanMinutes: 360, nights: 3, shortNights: 2 })
  })

  it('keeps the latest VO2max, to one decimal', () => {
    expect(summary.vo2max).toEqual({ value: 41.3, day: '2025-03-02' })
  })

  it('leaves the step figures empty for a member without steps', () => {
    const empty = summarizeMember({ ...user, id: 'U9002' }, 'day,data_type_id,data_type,value\n', 2025)
    expect(empty.steps).toEqual({ mean: null, days: 0, last90: null })
    expect(empty.sleep).toEqual({ meanMinutes: null, nights: 0, shortNights: 0 })
    expect(empty.vo2max).toBeNull()
    expect(empty.weeklySteps.every((v) => v === null)).toBe(true)
  })
})

describe('buildSummary and serializeSummary', () => {
  const files: Record<string, string> = {
    'daily/U9001.csv': DAILY_CSV,
    'daily/U9002.csv': 'day,data_type_id,data_type,value\n',
  }
  const summary = buildSummary(parseUsers(USERS_CSV), (file) => files[file], 2025)

  it('keeps the Thryve data type IDs and the calendar', () => {
    expect(summary.dataTypes).toEqual({ steps: 1000, sleepDuration: 2000, vo2max: 3030 })
    expect(summary.weekStarts).toEqual(weekStarts(2025))
    expect(summary.members.map((m) => m.id)).toEqual(['U9001', 'U9002'])
  })

  it('writes valid JSON, one member per line', () => {
    const text = serializeSummary(summary)
    expect(JSON.parse(text)).toEqual(summary)
    const memberLines = text.split('\n').filter((line) => line.trimStart().startsWith('{"id"'))
    expect(memberLines).toHaveLength(2)
  })
})
