// Generate fresh demonstration readings. No partner rows are used by the public image.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { MemberSummary, WatchSummary } from '../../server/data/watch-summary.types.ts'
import { summarizeMember, weekStarts } from './build-watch-summary.ts'

const YEAR = 2025
const DAY_MS = 86_400_000
const weeks = weekStarts(YEAR)
const firstMonday = Date.parse(weeks[0])
const dataTypes = { steps: 1000, sleepDuration: 2000, vo2max: 3030 } as const
const profiles = [
  { id: 'U0211', sex: 'male', source: 'Garmin', steps: 3700, sleep: 400, seed: 131 },
  { id: 'U0875', sex: 'female', source: 'Fitbit', steps: 4900, sleep: 425, seed: 257 },
] as const

function demoMember(profile: typeof profiles[number]): MemberSummary {
  let seed: number = profile.seed
  function sample() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }

  const rows = ['day,data_type_id,value']
  for (let i = 0; i < 365; i++) {
    const date = new Date(Date.UTC(YEAR, 0, 1) + i * DAY_MS)
    const day = date.toISOString().slice(0, 10)
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6
    const phase = Math.sin(2 * Math.PI * (i + profile.seed) / 35)
    const offWatch = Math.floor((date.getTime() - firstMonday) / (7 * DAY_MS)) % 17 === profile.seed % 17
    if (!offWatch && sample() < 0.88) {
      const steps = Math.max(0, profile.steps + phase * 1850 + (sample() - 0.5) * 4100 + (weekend ? -350 : 0))
      rows.push(`${day},${dataTypes.steps},${Math.round(steps)}`)
    }
    if (!offWatch && sample() < 0.75) {
      const sleep = profile.sleep + phase * 35 + (sample() - 0.5) * 155 + (weekend ? 15 : 0)
      rows.push(`${day},${dataTypes.sleepDuration},${Math.round(sleep)}`)
    }
  }
  return summarizeMember({
    id: profile.id, sex: profile.sex, source: profile.source, ageBand: '50-59',
    dailyFile: '', daysWithData: 0,
  }, rows.join('\n'), YEAR)
}

const summary: WatchSummary = {
  version: 1,
  year: YEAR,
  generatedBy: 'Independent Lucide deployment fixture',
  dataTypes,
  weekStarts: weeks,
  members: profiles.map(demoMember),
}

const target = process.argv[2] ?? fileURLToPath(new URL('../../server/data/demo-summary.json', import.meta.url))
writeFileSync(target, JSON.stringify(summary) + '\n')
