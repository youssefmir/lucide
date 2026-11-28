import type { WearableMetric, WearableSummary } from '../../../server/thryve'

const DAY = 86_400_000
export const APPLE_EXPORT_LIMIT = 160 * 1024 * 1024
type SleepInterval = { start: number; end: number }
type Rows<T> = Map<string, Map<string, T>>
const SLEEP_VALUES = new Set([
  'HKCategoryValueSleepAnalysisAsleep', 'HKCategoryValueSleepAnalysisAsleepUnspecified',
  'HKCategoryValueSleepAnalysisAsleepCore', 'HKCategoryValueSleepAnalysisAsleepDeep',
  'HKCategoryValueSleepAnalysisAsleepREM', '1', '3', '4', '5',
])

function summary<T>(rows: Rows<T>, value: (row: T) => number): WearableMetric | null {
  const best = [...rows.values()].reduce<Map<string, T> | undefined>(
    (selected, current) => !selected || current.size > selected.size ? current : selected, undefined,
  )
  if (!best?.size) return null
  const dates = [...best.keys()].sort()
  return {
    source: 'Apple Health export', days: dates.length, firstDay: dates[0], lastDay: dates[dates.length - 1],
    mean: [...best.values()].reduce((sum, row) => sum + value(row), 0) / dates.length,
  }
}

function grouped<T>(rows: Rows<T>, source: string) {
  const existing = rows.get(source)
  if (existing) return existing
  const empty = new Map<string, T>()
  rows.set(source, empty)
  return empty
}

function asleepMinutes(intervals: SleepInterval[]) {
  let end = -Infinity
  let seconds = 0
  for (const row of intervals.sort((a, b) => a.start - b.start)) {
    seconds += Math.max(0, row.end - Math.max(end, row.start)) / 1000
    end = Math.max(end, row.end)
  }
  return seconds / 60
}

/** Read Apple Health record attributes in a worker, without keeping unrelated records. */
export async function summarizeAppleHealth(stream: ReadableStream<Uint8Array>, now = new Date()): Promise<WearableSummary> {
  const to = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
  const from = new Date(Date.parse(to) - 28 * DAY).toISOString().slice(0, 10)
  const steps: Rows<number> = new Map()
  const sleeps: Rows<SleepInterval[]> = new Map()
  const countedSteps = new Set<string>()
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let remaining = ''
  let bytes = 0
  let valid = false

  function addRecord(raw: string) {
    if (!raw.includes('HKQuantityTypeIdentifierStepCount') && !raw.includes('HKCategoryTypeIdentifierSleepAnalysis')) return
    const attr = new Map([...raw.matchAll(/([A-Za-z]\w*)="([^"]*)"/g)].map((match) => [match[1], match[2]]))
    const type = attr.get('type')
    const source = [attr.get('sourceName') ?? 'Apple Health', attr.get('device') ?? ''].join('|')
    const endTime = attr.get('endDate') ?? ''
    const day = endTime.slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < from || day >= to) return
    const startTime = attr.get('startDate') ?? ''
    if (type === 'HKQuantityTypeIdentifierStepCount') {
      const count = Number(attr.get('value') ?? NaN)
      const key = [source, startTime, endTime, count].join('|')
      if (!Number.isSafeInteger(count) || count < 0 || countedSteps.has(key)) return
      countedSteps.add(key)
      const days = grouped(steps, source)
      days.set(day, (days.get(day) ?? 0) + count)
    } else if (type === 'HKCategoryTypeIdentifierSleepAnalysis' && SLEEP_VALUES.has(attr.get('value') ?? '')) {
      const start = Date.parse(startTime)
      const end = Date.parse(endTime)
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end - start > DAY) return
      // Group evening and early-morning segments under the morning when the night ends.
      const morning = Number(endTime.slice(11, 13)) >= 12 ? new Date(Date.parse(day) + DAY).toISOString().slice(0, 10) : day
      if (morning >= to) return
      const nights = grouped(sleeps, source)
      const intervals = nights.get(morning) ?? []
      intervals.push({ start, end })
      nights.set(morning, intervals)
    }
  }

  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (value) {
        bytes += value.length
        if (bytes > APPLE_EXPORT_LIMIT) throw Error('Apple Health export is too large')
        remaining += decoder.decode(value, { stream: true })
      } else if (done) remaining += decoder.decode()
      valid ||= /<HealthData(?:\s|>)/.test(remaining)
      const end = valid && !done ? remaining.lastIndexOf('>') + 1 : done ? remaining.length : 0
      for (const record of remaining.slice(0, end).matchAll(/<Record\s+([^>]*?)>/g)) addRecord(record[1])
      remaining = remaining.slice(end)
      if (remaining.length > 1024 * 1024) throw Error('Invalid Apple Health XML')
      if (done) break
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
  if (!valid) throw Error('Invalid Apple Health XML')
  return { steps: summary(steps, (x) => x), sleepMinutes: summary(sleeps, asleepMinutes) }
}

/** Apple exports a ZIP. Read only its export.xml entry; never extract archive paths. */
export async function appleXml(file: File): Promise<ReadableStream<Uint8Array>> {
  if (!/\.zip$/i.test(file.name)) return file.stream()
  const tailStart = Math.max(0, file.size - 65557)
  const tail = new DataView(await file.slice(tailStart).arrayBuffer())
  let eocd = tail.byteLength - 22
  while (eocd >= 0 && (tail.getUint32(eocd, true) !== 0x06054b50 || eocd + 22 + tail.getUint16(eocd + 20, true) !== tail.byteLength)) eocd--
  if (eocd < 0) throw Error('Invalid Apple Health archive')
  const directorySize = tail.getUint32(eocd + 12, true)
  const directoryAt = tail.getUint32(eocd + 16, true)
  if (directorySize > 4 * 1024 * 1024 || directoryAt + directorySize > tailStart + eocd) throw Error('Invalid archive directory')
  const entries = new DataView(await file.slice(directoryAt, directoryAt + directorySize).arrayBuffer())
  const decoder = new TextDecoder()

  for (let at = 0; at + 46 <= entries.byteLength;) {
    if (entries.getUint32(at, true) !== 0x02014b50) break
    const nameLength = entries.getUint16(at + 28, true)
    const next = at + 46 + nameLength + entries.getUint16(at + 30, true) + entries.getUint16(at + 32, true)
    if (next > entries.byteLength) break
    const name = decoder.decode(new Uint8Array(entries.buffer, at + 46, nameLength))
    if (/(^|\/)export\.xml$/i.test(name)) {
      const packed = entries.getUint32(at + 20, true)
      if (entries.getUint32(at + 24, true) > APPLE_EXPORT_LIMIT || entries.getUint16(at + 8, true) & 1) throw Error('Unsupported Apple Health archive')
      const header = entries.getUint32(at + 42, true)
      const local = new DataView(await file.slice(header, header + 30).arrayBuffer())
      if (local.byteLength < 30 || local.getUint32(0, true) !== 0x04034b50) throw Error('Invalid archive entry')
      const start = header + 30 + local.getUint16(26, true) + local.getUint16(28, true)
      if (start + packed > directoryAt) throw Error('Invalid archive entry')
      const stream = file.slice(start, start + packed).stream()
      const method = entries.getUint16(at + 10, true)
      if (method === 0) return stream
      if (method === 8) return stream.pipeThrough(new DecompressionStream('deflate-raw'))
      throw Error('Unsupported Apple Health archive')
    }
    at = next
  }
  throw Error('No export.xml in Apple Health archive')
}
