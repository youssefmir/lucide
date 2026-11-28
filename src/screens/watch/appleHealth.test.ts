import { describe, expect, it } from 'vitest'
import { summarizeAppleHealth } from './appleHealth'

const now = new Date(2026, 10, 28, 12)
const record = (type: string, source: string, start: string, end: string, value: string) =>
  `<Record type="${type}" sourceName="${source}" startDate="${start} +0100" endDate="${end} +0100" value="${value}"/>`
const steps = 'HKQuantityTypeIdentifierStepCount'
const sleep = 'HKCategoryTypeIdentifierSleepAnalysis'

describe('Apple Health import', () => {
  it('keeps one source per measure, skips today, and merges overlapping sleep records', async () => {
    const xml = '<HealthData>' + [
      record(steps, 'Phone', '2026-11-25 10:00:00', '2026-11-25 11:00:00', '600'),
      record(steps, 'Phone', '2026-11-26 10:00:00', '2026-11-26 11:00:00', '900'),
      record(steps, 'Phone', '2026-11-26 10:00:00', '2026-11-26 11:00:00', '900'),
      record(steps, 'Watch', '2026-11-26 10:00:00', '2026-11-26 11:00:00', '900'),
      record(steps, 'Phone', '2026-11-28 10:00:00', '2026-11-28 11:00:00', '400'),
      record(sleep, 'Watch', '2026-11-25 23:00:00', '2026-11-26 03:00:00', 'HKCategoryValueSleepAnalysisAsleepCore'),
      record(sleep, 'Watch', '2026-11-26 02:00:00', '2026-11-26 07:00:00', 'HKCategoryValueSleepAnalysisAsleepDeep'),
      record(sleep, 'Watch', '2026-11-26 07:00:00', '2026-11-26 08:00:00', 'HKCategoryValueSleepAnalysisAwake'),
    ].join('') + '</HealthData>'
    const chunks = xml.match(/.{1,27}/g) ?? []
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const encoder = new TextEncoder()
        for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
        controller.close()
      },
    })
    const result = await summarizeAppleHealth(stream, now)
    expect(result.steps).toMatchObject({ mean: 750, days: 2 })
    expect(result.sleepMinutes).toMatchObject({ mean: 480, days: 1 })
  })

  it('rejects other XML documents', async () => {
    await expect(summarizeAppleHealth(new Blob(['<Root/>']).stream(), now)).rejects.toThrow('Apple Health')
  })
})
