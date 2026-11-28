// A weekly line chart in hand-written SVG, after the dataviz skill: a 2px line with a soft fill,
// hairline gridlines, dashed reference lines with direct labels, an end dot with a surface ring,
// and a crosshair that snaps to the nearest week (pointer, touch or arrow keys). The readout row
// above the plot gives the value, so a finger never hides it.
//
// The idea of a small hand-drawn SVG series comes from Pulsar's Sparkline
// (Health-Monitoring-Software, src/ui/index.tsx:232-297); this is a new component.

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { cx } from '../../ui'
import {
  areaPath,
  isolatedPoints,
  lastIndex,
  linePath,
  linearScale,
  monthTicks,
  nearestIndex,
  stepIndex,
  type Series,
  type YAxis,
} from './chart'
import { COPY } from './copy'

export interface Reference {
  value: number
  label: string
}

interface WeeklyChartProps {
  values: Series
  weekStarts: string[]
  year: number
  axis: YAxis
  references?: Reference[]
  formatTick: (value: number) => string
  formatValue: (value: number) => string
  /** The accessible name of the chart, also its caption while no week is selected. */
  label: string
  height?: number
  /** The main series is ink; a side signal is drawn in the muted grey. */
  tone?: 'ink' | 'muted'
  /** A soft fill under the line, for a series that starts from 0. */
  area?: boolean
}

const MARGIN = { top: 12, right: 4, bottom: 26, left: 34 }

function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(fallback)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    setWidth(element.clientWidth || fallback)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width) || fallback))
    observer.observe(element)
    return () => observer.disconnect()
  }, [fallback])
  return [ref, width] as const
}

export function WeeklyChart({
  values,
  weekStarts,
  year,
  axis,
  references = [],
  formatTick,
  formatValue,
  label,
  height = 220,
  tone = 'ink',
  area = false,
}: WeeklyChartProps) {
  const [box, width] = useWidth(600)
  const [active, setActive] = useState<number | null>(null)

  const left = MARGIN.left
  const right = Math.max(left + 10, width - MARGIN.right)
  const top = MARGIN.top
  const bottom = height - MARGIN.bottom
  const x = linearScale([0, Math.max(1, values.length - 1)], [left, right])
  const y = linearScale([0, axis.max], [bottom, top])

  const last = lastIndex(values)
  // A gridline that would sit on a reference line goes: the reference line carries its own label.
  const ticks = axis.ticks.filter((t) => t === 0 || references.every((r) => Math.abs(y(t) - y(r.value)) > 10))
  const lineClass = tone === 'ink' ? 'stroke-ink' : 'stroke-muted'
  const dotClass = tone === 'ink' ? 'fill-ink' : 'fill-muted'
  const shown = active ?? last
  const readout = (i: number) => {
    const v = values[i]
    return `${COPY.weekOf(weekStarts[i])}: ${v === null ? COPY.noData : formatValue(v)}`
  }

  function pointAt(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const i = nearestIndex(e.clientX - rect.left, values, x)
    if (i >= 0) setActive(i)
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const from = active ?? last
    let to: number | null = null
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') to = stepIndex(values, from, -1)
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') to = stepIndex(values, from, 1)
    else if (e.key === 'Home') to = stepIndex(values, -1, 1)
    else if (e.key === 'End') to = last
    else if (e.key === 'Escape') setActive(null)
    if (to !== null && to >= 0) {
      e.preventDefault()
      setActive(to)
    }
  }

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex min-h-6 flex-wrap items-baseline justify-between gap-x-4 text-sm">
        {active === null ? (
          <span className="font-light text-muted">{label}</span>
        ) : (
          <>
            <span className="font-medium">{values[active] === null ? COPY.noData : formatValue(values[active] as number)}</span>
            <span className="font-light text-muted">{COPY.weekOf(weekStarts[active])}</span>
          </>
        )}
      </figcaption>

      <div ref={box} className="relative" style={{ height }}>
        <svg width={width} height={height} className="absolute inset-0 overflow-visible" aria-hidden>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={left} x2={right} y1={y(tick)} y2={y(tick)} className="stroke-line" strokeWidth={1} />
              <text x={left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-quiet font-mono text-[10px]">
                {formatTick(tick)}
              </text>
            </g>
          ))}

          {monthTicks(weekStarts, year).map(({ index, label: month }) => (
            <text
              key={month}
              x={x(index)}
              y={bottom + 18}
              className="fill-quiet font-mono text-[10px] tracking-wide uppercase"
            >
              {month}
            </text>
          ))}

          {area && <path d={areaPath(values, x, y, bottom)} className={cx(dotClass, 'opacity-[0.06]')} />}

          {references.map((ref) => (
            <g key={ref.value}>
              <line
                x1={left}
                x2={right}
                y1={y(ref.value)}
                y2={y(ref.value)}
                className="stroke-quiet"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              {/* Ends short of the right edge, clear of the end dot; the halo keeps it readable over the line. */}
              <text
                x={right - 12}
                y={y(ref.value) - 6}
                textAnchor="end"
                className="fill-muted stroke-panel font-mono text-[10px] tracking-wide [paint-order:stroke] [stroke-linejoin:round] [stroke-width:4px]"
              >
                {ref.label}
              </text>
            </g>
          ))}

          <path
            d={linePath(values, x, y)}
            fill="none"
            className={lineClass}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {isolatedPoints(values).map((i) => (
            <circle key={i} cx={x(i)} cy={y(values[i] as number)} r={2.5} className={dotClass} />
          ))}

          {active !== null && (
            <line x1={x(active)} x2={x(active)} y1={top} y2={bottom} className="stroke-ink/30" strokeWidth={1} />
          )}
          {shown >= 0 && values[shown] !== null && (
            <circle
              cx={x(shown)}
              cy={y(values[shown] as number)}
              r={4.5}
              className={cx(dotClass, 'stroke-panel')}
              strokeWidth={2}
            />
          )}
        </svg>

        <div
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={values.length - 1}
          aria-valuenow={shown >= 0 ? shown : 0}
          aria-valuetext={shown >= 0 ? readout(shown) : COPY.noData}
          onPointerDown={pointAt}
          onPointerMove={pointAt}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
          onKeyDown={onKeyDown}
          onFocus={() => setActive((a) => a ?? (last >= 0 ? last : null))}
          onBlur={() => setActive(null)}
          className="absolute inset-0 cursor-crosshair touch-pan-y rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        />
      </div>
    </figure>
  )
}
