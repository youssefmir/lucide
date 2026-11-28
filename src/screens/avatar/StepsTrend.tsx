// Steps a day, by week: the signal behind today's quest. When walking slipped, the last 4 weeks are
// shaded and a hairline marks the level of the 8 weeks before, so the member sees when it started.
// One series: no legend, the title names it. Hover or focus a week for its value; the table below
// the chart (for screen readers) and the quest's facts carry the same numbers.

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Label } from '../../ui'
import type { WeekPoint } from './quest'

// Categorical slot 1 of the dataviz reference palette, validated on the page surface (#ededed).
const SERIES = '#257de0'
const HEIGHT = 112
const PAD = { top: 14, right: 44, bottom: 20, left: 4 }

function weekLabel(week: string) {
  return new Date(`${week}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
}
const format = (n: number) => Math.round(n / 100) * 100

export function StepsTrend({
  points,
  shadeLast = 0,
  shadeSince,
  before,
}: {
  points: WeekPoint[]
  shadeLast?: number
  /** Shade from this week on (a rupture's first week), instead of the last weeks. */
  shadeSince?: string
  before?: number
}) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(320)
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(200, entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  if (points.length < 2) return null
  const values = points.map((p) => p.steps)
  const max = Math.max(...values, before ?? 0) * 1.1
  const plotW = width - PAD.left - PAD.right
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (i / (points.length - 1)) * plotW
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.steps).toFixed(1)}`).join('')
  const area = `${path}L${x(points.length - 1).toFixed(1)},${PAD.top + plotH}L${x(0).toFixed(1)},${PAD.top + plotH}Z`
  const last = points.length - 1
  const sinceIndex = shadeSince ? points.findIndex((p) => p.week >= shadeSince) : -1
  const shadeFrom = sinceIndex > 0 ? sinceIndex : shadeLast > 0 ? Math.max(0, points.length - shadeLast) : null

  function onMove(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - rect.left - PAD.left) / plotW
    setActive(Math.max(0, Math.min(last, Math.round(ratio * last))))
  }

  const shown = active ?? last
  return (
    <figure className="flex flex-col gap-2">
      <Label>Steps a day, by week</Label>
      <div ref={box} className="relative">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Steps a day over the last ${points.length} weeks, from ${format(values[0]).toLocaleString('en')} to ${format(values[last]).toLocaleString('en')}.`}
          tabIndex={0}
          onPointerMove={onMove}
          onPointerLeave={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setActive((a) => Math.max(0, (a ?? last) - 1))
            if (e.key === 'ArrowRight') setActive((a) => Math.min(last, (a ?? last) + 1))
          }}
          onBlur={() => setActive(null)}
          className="block touch-pan-y outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {shadeFrom !== null && (
            <rect
              x={x(shadeFrom) - 6}
              y={PAD.top - 6}
              width={x(last) - x(shadeFrom) + 12}
              height={plotH + 6}
              rx={4}
              fill="#1a1a1a"
              fillOpacity={0.05}
            />
          )}
          <line x1={PAD.left} x2={PAD.left + plotW} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke="#d9d9d5" strokeWidth={1} />
          {before !== undefined && (
            <>
              <line x1={PAD.left} x2={PAD.left + plotW} y1={y(before)} y2={y(before)} stroke="#b9b4aa" strokeWidth={1} />
              <text x={PAD.left + plotW + 6} y={y(before) + 4} className="fill-muted text-[11px]">
                {format(before).toLocaleString('en')}
              </text>
            </>
          )}
          <path d={area} fill={SERIES} fillOpacity={0.1} />
          <path d={path} fill="none" stroke={SERIES} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {active !== null && (
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotH} stroke="#8f8f8f" strokeWidth={1} />
          )}
          <circle cx={x(shown)} cy={y(points[shown].steps)} r={4} fill={SERIES} stroke="#ffffff" strokeWidth={2} />
          {active === null && (
            <text x={x(last) + 8} y={y(points[last].steps) + 4} className="fill-ink text-[11px] font-medium">
              {format(points[last].steps).toLocaleString('en')}
            </text>
          )}
          <text x={PAD.left} y={HEIGHT - 4} className="fill-muted text-[11px]">
            {weekLabel(points[0].week)}
          </text>
          <text x={x(last)} y={HEIGHT - 4} textAnchor="end" className="fill-muted text-[11px]">
            {weekLabel(points[last].week)}
          </text>
        </svg>
        {active !== null && (
          <div
            className="pointer-events-none absolute -top-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs shadow-none"
            style={{ left: Math.min(Math.max(x(active) - 60, 0), width - 132), width: 132 }}
          >
            <p className="text-muted">Week of {weekLabel(points[active].week)}</p>
            <p className="font-medium">{format(points[active].steps).toLocaleString('en')} steps a day</p>
          </div>
        )}
      </div>
      {shadeFrom !== null && before !== undefined && (
        <figcaption className="text-xs font-light text-muted">
          {shadeSince ? 'Shaded: since the change. Line: your level before.' : 'Shaded: the last 4 weeks. Line: your level in the 8 weeks before.'}
        </figcaption>
      )}
      <table className="sr-only">
        <caption>Steps a day, by week</caption>
        <tbody>
          {points.map((p) => (
            <tr key={p.week}>
              <th scope="row">Week of {weekLabel(p.week)}</th>
              <td>{format(p.steps).toLocaleString('en')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
