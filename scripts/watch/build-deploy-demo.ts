// Public deployment fixture. No source data, copied readings or derived partner records.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { MemberSummary, WatchSummary } from '../../server/data/watch-summary.types.ts'

const DAY_MS = 86_400_000
const weekStarts = Array.from({ length: 53 }, (_, i) =>
  new Date(Date.UTC(2024, 11, 30) + i * 7 * DAY_MS).toISOString().slice(0, 10),
)

const profiles: Array<{ id: string; sex: MemberSummary['sex']; source: string; steps: number; sleep: number }> = [
  { id: 'U0211', sex: 'male', source: 'Garmin', steps: 4850, sleep: 402 },
  { id: 'U0875', sex: 'female', source: 'Fitbit', steps: 4150, sleep: 431 },
]

function demoMember({ id, sex, source, steps, sleep }: typeof profiles[number]): MemberSummary {
  const variation = [0, -2, 1, 3, -1, 2, -3]
  return {
    id, sex, ageBand: '50-59', source, daysWithData: 365,
    weeklySteps: weekStarts.map((_, i) => steps + 180 * variation[i % variation.length]),
    weeklySleep: weekStarts.map((_, i) => sleep + 9 * variation[(i + 2) % variation.length]),
    steps: { mean: steps, days: 365, last90: { mean: steps, days: 90, from: '2025-10-03', to: '2025-12-31' } },
    sleep: { meanMinutes: sleep, nights: 365, shortNights: 0 },
    vo2max: null,
  }
}

const summary: WatchSummary = {
  version: 1,
  year: 2025,
  generatedBy: 'Independent Lucide deployment fixture',
  dataTypes: { steps: 1000, sleepDuration: 2000, vo2max: 3030 },
  weekStarts,
  members: profiles.map(demoMember),
}

const target = process.argv[2] ?? fileURLToPath(new URL('../../server/data/watch-summary.json', import.meta.url))
writeFileSync(target, JSON.stringify(summary) + '\n')
