// Pure geometry for the weekly charts (hand-written SVG, see WeeklyChart.tsx).

export type Series = (number | null)[]

const isValue = (v: number | null): v is number => v !== null && Number.isFinite(v)

/** A clean tick step (1, 2, 2.5 or 5 times a power of ten) giving about `intervals` intervals. */
export function niceStep(span: number, intervals: number): number {
  const raw = span / intervals
  if (!(raw > 0)) return 1
  const power = 10 ** Math.floor(Math.log10(raw))
  for (const m of [1, 2, 2.5, 5]) if (m * power >= raw) return m * power
  return 10 * power
}

/** Multiples of `step` from 0 up to `max`. */
export function ticksUpTo(max: number, step: number): number[] {
  const ticks: number[] = []
  for (let i = 0; i * step <= max + step * 1e-9; i++) ticks.push(Math.round(i * step * 1e6) / 1e6)
  return ticks
}

export interface YAxis {
  max: number
  ticks: number[]
}

/** The steps axis: from 0, with room above the highest reference line for its label. */
export function stepsAxis(values: Series, highestReference: number): YAxis {
  const max = Math.max(highestReference * 1.12, ...values.filter(isValue))
  return { max, ticks: ticksUpTo(max, niceStep(max, 3)) }
}

/**
 * The sleep axis, in hours: from 0, at least up to 9 hours, a tick every 4 hours. No tick at 6:
 * the short-sleep line sits there with its own label.
 */
export function sleepAxis(hours: Series): YAxis {
  const max = Math.max(9, Math.ceil(Math.max(0, ...hours.filter(isValue))))
  return { max, ticks: ticksUpTo(max, 4) }
}

/** Axis labels: in full under 10,000; compact (5K, 10K) on an axis that reaches 10,000. */
export function tickLabel(value: number, axisMax: number): string {
  if (axisMax < 10_000) return value.toLocaleString('en-GB')
  return value === 0 ? '0' : `${Math.round((value / 1000) * 10) / 10}K`
}

export type Scale = (v: number) => number

export function linearScale(domain: [number, number], range: [number, number]): Scale {
  const [d0, d1] = domain
  const [r0, r1] = range
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0)
  return (v) => r0 + (v - d0) * k
}

const point = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`

/** Runs of consecutive values, so a week without data breaks the line. */
export function runs(values: Series): number[][] {
  const out: number[][] = []
  let current: number[] = []
  values.forEach((v, i) => {
    if (isValue(v)) current.push(i)
    else if (current.length > 0) {
      out.push(current)
      current = []
    }
  })
  if (current.length > 0) out.push(current)
  return out
}

/** The SVG path of the line: one sub-path per run of weeks with data. */
export function linePath(values: Series, x: Scale, y: Scale): string {
  return runs(values)
    .map((run) => run.map((i, k) => `${k === 0 ? 'M' : 'L'}${point(x(i), y(values[i] as number))}`).join(''))
    .join('')
}

/** The SVG path of the soft fill under the line, down to `baselineY`. */
export function areaPath(values: Series, x: Scale, y: Scale, baselineY: number): string {
  return runs(values)
    .filter((run) => run.length > 1)
    .map((run) => {
      const top = run.map((i) => `L${point(x(i), y(values[i] as number))}`).join('')
      return `M${point(x(run[0]), baselineY)}${top}L${point(x(run[run.length - 1]), baselineY)}Z`
    })
    .join('')
}

/** Weeks with data that have no neighbour with data: the line can't show them, a dot does. */
export function isolatedPoints(values: Series): number[] {
  return runs(values)
    .filter((run) => run.length === 1)
    .map((run) => run[0])
}

/** The week with data closest to `px`, or -1 when no week has data. */
export function nearestIndex(px: number, values: Series, x: Scale): number {
  let best = -1
  let bestDistance = Infinity
  values.forEach((v, i) => {
    if (!isValue(v)) return
    const distance = Math.abs(x(i) - px)
    if (distance < bestDistance) {
      best = i
      bestDistance = distance
    }
  })
  return best
}

/** The previous or next week with data, for the arrow keys. Stays put at the ends. */
export function stepIndex(values: Series, from: number, direction: 1 | -1): number {
  for (let i = from + direction; i >= 0 && i < values.length; i += direction) {
    if (isValue(values[i])) return i
  }
  return from
}

export function lastIndex(values: Series): number {
  for (let i = values.length - 1; i >= 0; i--) if (isValue(values[i])) return i
  return -1
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** The weeks that hold the 1st of each of `months` (0 = January), labelled for the x-axis. */
export function monthTicks(
  weekStarts: string[],
  year: number,
  months: number[] = [0, 3, 6, 9],
): { index: number; label: string }[] {
  const starts = weekStarts.map((day) => Date.parse(`${day}T00:00:00Z`))
  return months.flatMap((month) => {
    const first = Date.UTC(year, month, 1)
    const index = starts.findIndex((start) => first >= start && first < start + 7 * 86_400_000)
    return index < 0 ? [] : [{ index, label: MONTHS[month] }]
  })
}
