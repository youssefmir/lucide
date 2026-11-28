// Builds server/data/watch-summary.json from the local Thryve files.
//
//   node scripts/watch/build-watch-summary.ts [thryve-dir] [out-file]
//
// Defaults, from the repository root: data/thryve/ (or $THRYVE_DIR) and
// server/data/watch-summary.json. Node 24 runs this file as it is (it strips the types),
// and it only uses node: built-ins.
//
// The Thryve files are for the hackathon only: they stay in data/thryve/, which git ignores.
// Only the summary is committed: weekly means and a few figures per member, never a daily row.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import type {
  MemberSummary,
  Sex,
  ThryveDataTypes,
  WatchSummary,
} from '../../server/data/watch-summary.types.ts'

/** Thryve's daily data type IDs (data/thryve/README.md), kept so the live API can replace the file. */
export const DATA_TYPES: ThryveDataTypes = { steps: 1000, sleepDuration: 2000, vo2max: 3030 }

/** The year the synthetic dataset covers. */
export const YEAR = 2025

/** The window the `inactivity` lever reads: the member's last 90 days of data (spec, "Rules in code"). */
export const LAST_DAYS = 90

/** A short night: 6 hours or less, against 7 hours in Sabia 2021 (docs/FACTS.md, section 5). */
export const SHORT_NIGHT_MINUTES = 360

const GENERATED_BY = 'scripts/watch/build-watch-summary.ts'
const DAY_MS = 86_400_000
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

// ---------------------------------------------------------------------------------------------
// CSV

/** Splits CSV text into rows of fields. Handles quoted fields ("a, b"), doubled quotes and CRLF. */
export function parseCsv(text: string): string[][] {
  // The daily files have no quotes: take the fast path.
  if (!text.includes('"')) {
    return text
      .split(/\r?\n/)
      .filter((line) => line !== '')
      .map((line) => line.split(','))
  }
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch !== '"') field += ch
      else if (text[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = false
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      field = ''
      if (row.length > 1 || row[0] !== '') rows.push(row)
      row = []
    } else field += ch
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

function columnIndex<const K extends string>(header: string[], names: readonly K[]): Record<K, number> {
  const index = {} as Record<K, number>
  for (const name of names) {
    const i = header.indexOf(name)
    if (i < 0) throw new Error(`Missing CSV column "${name}"`)
    index[name] = i
  }
  return index
}

// ---------------------------------------------------------------------------------------------
// users.csv

export interface UserRow {
  id: string
  sex: Sex
  ageBand: string
  source: string
  /** Path of the daily file, relative to the Thryve folder. */
  dailyFile: string
  /** As users.csv states it; the summary recounts it from the daily file. */
  daysWithData: number
}

export function parseUsers(csv: string): UserRow[] {
  const [header = [], ...rows] = parseCsv(csv)
  const col = columnIndex(header, [
    'user_id',
    'gender',
    'age_band',
    'data_source',
    'daily_file',
    'days_with_data',
  ])
  return rows.map((row) => {
    const cell = (i: number) => (row[i] ?? '').trim()
    const id = cell(col.user_id)
    const sex = cell(col.gender)
    if (sex !== 'female' && sex !== 'male') throw new Error(`${id}: unknown gender "${sex}"`)
    return {
      id,
      sex,
      ageBand: cell(col.age_band),
      source: cell(col.data_source),
      dailyFile: cell(col.daily_file),
      daysWithData: Number(cell(col.days_with_data)),
    }
  })
}

// ---------------------------------------------------------------------------------------------
// Calendar (whole days, no time zone: Thryve days are local calendar days)

/** Days since 1 January 1970 for a day such as "2025-03-14". */
export function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / DAY_MS
}

export function isoDay(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10)
}

/** The Monday of each week that touches the year. The first is on or before 1 January. */
export function weekStarts(year: number): string[] {
  const jan1 = dayNumber(`${year}-01-01`)
  const dec31 = dayNumber(`${year}-12-31`)
  const mondayOffset = (new Date(jan1 * DAY_MS).getUTCDay() + 6) % 7
  const starts: string[] = []
  for (let day = jan1 - mondayOffset; day <= dec31; day += 7) starts.push(isoDay(day))
  return starts
}

// ---------------------------------------------------------------------------------------------
// One member

function mean(values: Iterable<number>): number | null {
  let sum = 0
  let n = 0
  for (const v of values) {
    sum += v
    n++
  }
  return n === 0 ? null : sum / n
}

const round = (v: number | null) => (v === null ? null : Math.round(v))

function weeklyMeans(byDay: Map<number, number>, firstMonday: number, weeks: number): (number | null)[] {
  const sum = new Array<number>(weeks).fill(0)
  const count = new Array<number>(weeks).fill(0)
  for (const [day, value] of byDay) {
    const week = Math.floor((day - firstMonday) / 7)
    sum[week] += value
    count[week]++
  }
  return sum.map((s, week) => (count[week] === 0 ? null : Math.round(s / count[week])))
}

/** Mean over the `days` calendar days that end on the last day with a value. */
function lastDaysMean(byDay: Map<number, number>, days: number): MemberSummary['steps']['last90'] {
  if (byDay.size === 0) return null
  const to = Math.max(...byDay.keys())
  const from = to - (days - 1)
  const inWindow = [...byDay].filter(([day]) => day >= from).map(([, value]) => value)
  return {
    mean: Math.round(mean(inWindow) ?? 0),
    days: inWindow.length,
    from: isoDay(from),
    to: isoDay(to),
  }
}

/**
 * Summarizes one member's daily file (columns day, data_type_id, data_type, value).
 * Only the days of `year` count. If a day repeats a data type, the last row wins.
 */
export function summarizeMember(user: UserRow, dailyCsv: string, year: number = YEAR): MemberSummary {
  const weeks = weekStarts(year)
  const firstMonday = dayNumber(weeks[0])
  const yearStart = dayNumber(`${year}-01-01`)
  const yearEnd = dayNumber(`${year}-12-31`)

  const steps = new Map<number, number>()
  const sleep = new Map<number, number>()
  const vo2max = new Map<number, number>()
  const daysWithData = new Set<number>()

  const [header = [], ...rows] = parseCsv(dailyCsv)
  const col = columnIndex(header, ['day', 'data_type_id', 'value'])
  for (const row of rows) {
    const dayText = row[col.day] ?? ''
    if (!ISO_DAY.test(dayText)) continue
    const day = dayNumber(dayText)
    if (day < yearStart || day > yearEnd) continue
    daysWithData.add(day)

    const type = Number(row[col.data_type_id])
    const value = Number(row[col.value])
    if (!Number.isFinite(value)) continue // timestamps (2100, 2101) are not needed here
    if (type === DATA_TYPES.steps) steps.set(day, value)
    else if (type === DATA_TYPES.sleepDuration) sleep.set(day, value)
    else if (type === DATA_TYPES.vo2max) vo2max.set(day, value)
  }

  const lastVo2Day = vo2max.size === 0 ? null : Math.max(...vo2max.keys())
  const sleepValues = [...sleep.values()]

  return {
    id: user.id,
    sex: user.sex,
    ageBand: user.ageBand,
    source: user.source,
    daysWithData: daysWithData.size,
    weeklySteps: weeklyMeans(steps, firstMonday, weeks.length),
    weeklySleep: weeklyMeans(sleep, firstMonday, weeks.length),
    steps: {
      mean: round(mean(steps.values())),
      days: steps.size,
      last90: lastDaysMean(steps, LAST_DAYS),
    },
    sleep: {
      meanMinutes: round(mean(sleepValues)),
      nights: sleepValues.length,
      shortNights: sleepValues.filter((minutes) => minutes <= SHORT_NIGHT_MINUTES).length,
    },
    vo2max:
      lastVo2Day === null
        ? null
        : { value: Math.round(vo2max.get(lastVo2Day)! * 10) / 10, day: isoDay(lastVo2Day) },
  }
}

// ---------------------------------------------------------------------------------------------
// The whole file

export function buildSummary(
  users: UserRow[],
  readDaily: (dailyFile: string) => string,
  year: number = YEAR,
): WatchSummary {
  return {
    version: 1,
    year,
    generatedBy: GENERATED_BY,
    dataTypes: DATA_TYPES,
    weekStarts: weekStarts(year),
    members: users.map((user) => summarizeMember(user, readDaily(user.dailyFile), year)),
  }
}

/** One member per line: readable diffs, and a file well under 1 MB. */
export function serializeSummary(summary: WatchSummary): string {
  const { members, ...head } = summary
  const lines = Object.entries(head).map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},`)
  const memberLines = members.map((member) => `    ${JSON.stringify(member)}`).join(',\n')
  return ['{', ...lines, '  "members": [', memberLines, '  ]', '}', ''].join('\n')
}

// ---------------------------------------------------------------------------------------------
// Command line

function main(args: string[]): void {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
  const thryveDir = resolve(args[0] ?? process.env.THRYVE_DIR ?? join(root, 'data', 'thryve'))
  const outFile = resolve(args[1] ?? join(root, 'server', 'data', 'watch-summary.json'))

  const usersFile = join(thryveDir, 'users.csv')
  if (!existsSync(usersFile)) {
    console.error(
      `No Thryve data in ${thryveDir}.\n` +
        'Unzip the private release "thryve-data" into data/thryve/ (see README), or pass its path:\n' +
        '  node scripts/watch/build-watch-summary.ts <thryve-dir>',
    )
    process.exit(1)
  }

  const users = parseUsers(readFileSync(usersFile, 'utf8'))
  const summary = buildSummary(users, (file) => readFileSync(join(thryveDir, file), 'utf8'))

  const mismatched = summary.members.filter((m, i) => m.daysWithData !== users[i].daysWithData)
  if (mismatched.length > 0) {
    console.warn(`Days with data differ from users.csv for ${mismatched.map((m) => m.id).join(', ')}`)
  }

  const text = serializeSummary(summary)
  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, text)
  const kb = Math.round(Buffer.byteLength(text) / 1024)
  console.log(`Wrote ${summary.members.length} members to ${relative(root, outFile)} (${kb} KB).`)
  if (kb > 1024) console.warn('The summary is over 1 MB: the issue asks to stay under about 1 MB.')
}

const invokedAs = process.argv[1]
if (invokedAs && import.meta.url === pathToFileURL(resolve(invokedAs)).href) {
  main(process.argv.slice(2))
}
