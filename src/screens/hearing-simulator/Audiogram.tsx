// An audiogram-style chart of the simulated loss: today, at the target age, and with
// hearing aids. After the beep test, a dashed line adds the median for people of the target age.
// Hand-written SVG, drawn at the size of its box so the text stays readable on a phone. A hover
// and keyboard readout and a table view carry every value.

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { cx } from '../../ui'
import {
  PITCH_TICKS,
  axisMaxDb,
  bandPath,
  linePath,
  nearestIndex,
  pitchLabel,
  visibleLabels,
  xOf,
  yOf,
  type Frame,
} from './audiogramGeometry'
import { ISO_FREQUENCIES, extendedShiftProfile, type Sex } from './iso7029'
import { AIDED_SHARE_RESTORED, MAX_TARGET_AGE } from './rules'

interface Series {
  id: 'today' | 'target' | 'aided' | 'peers'
  name: string
  values: number[]
  line: string
  dot: string
  key: string
  /** The median of people that age: a dashed line, without dots. */
  dashed?: boolean
}

function Swatch({ series, short }: { series: Series; short?: boolean }) {
  const width = short ? 'w-3' : 'w-4'
  return series.dashed ? (
    <span aria-hidden className={cx(width, 'border-t-2 border-dashed', series.key)} />
  ) : (
    <span aria-hidden className={cx(width, 'h-0.5 rounded-full', series.key)} />
  )
}

const HEIGHT = 300
const LABEL_GAP = 16
/** Below this width, end labels give way to the legend. */
const NARROW = 480
const START_INDEX = ISO_FREQUENCIES.indexOf(4000)

function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { ref, width }
}

export function Audiogram({
  sex,
  age,
  targetAge,
  ears,
  aided,
  peers = false,
}: {
  sex: Sex
  /** The member's age today, and the age picked on the slider. */
  age: number
  targetAge: number
  /** The age the ears sound at a given age: the age itself, or more or less after the beep test. */
  ears: (age: number) => number
  aided: boolean
  /** After the beep test: add the median for people of the target age, dashed. */
  peers?: boolean
}) {
  const { ref, width } = useWidth<HTMLDivElement>(640)
  const [active, setActive] = useState<number | null>(null)
  const narrow = width < NARROW

  const later = targetAge > age
  const peerAge = later ? targetAge : age
  // The extended curves match the sound: ears that sound older than 70 keep ageing (iso7029.ts).
  const today = extendedShiftProfile(sex, ears(age))
  const target = extendedShiftProfile(sex, ears(Math.max(age, targetAge)))
  const withAids = today.map((db, i) => db + (target[i] - db) * (1 - AIDED_SHARE_RESTORED))
  const frame: Frame = {
    width,
    height: HEIGHT,
    left: 36,
    right: narrow ? 12 : 140,
    top: 26,
    bottom: 46,
    // Fixed per member, so the axis doesn't move with the slider.
    maxDb: axisMaxDb(extendedShiftProfile(sex, Math.max(ears(MAX_TARGET_AGE), MAX_TARGET_AGE))),
  }

  const atTarget = `${peers ? 'You at' : 'At'} ${targetAge}`
  const series: Series[] = [
    { id: 'today', name: peers ? 'You today' : 'Today', values: today, line: 'stroke-quiet', dot: 'fill-quiet', key: 'bg-quiet' },
    ...(later
      ? [
          {
            id: 'target' as const,
            name: aided ? `${atTarget}, without aids` : atTarget,
            values: target,
            line: 'stroke-ink',
            dot: 'fill-ink',
            key: 'bg-ink',
          },
        ]
      : []),
    ...(later && aided
      ? [
          {
            id: 'aided' as const,
            name: 'With hearing aids',
            values: withAids,
            line: 'stroke-lever-green',
            dot: 'fill-lever-green',
            key: 'bg-lever-green',
          },
        ]
      : []),
    ...(peers
      ? [
          {
            id: 'peers' as const,
            name: `${sex === 'female' ? 'Women' : 'Men'} of ${peerAge}, median`,
            values: extendedShiftProfile(sex, peerAge),
            line: 'stroke-ink/45',
            dot: '',
            key: 'border-ink/45',
            dashed: true,
          },
        ]
      : []),
  ]
  const faded = (s: Series) => aided && s.id === 'target'
  const last = ISO_FREQUENCIES.length - 1
  // The member's lines get their end label first, then the median.
  const labelled = [...series.filter((s) => !s.dashed).reverse(), ...series.filter((s) => s.dashed)]
  const endLabels = narrow
    ? []
    : visibleLabels(
        labelled.map((s) => ({ id: s.id, name: s.name, y: yOf(s.values[last], frame) })),
        LABEL_GAP,
      )
  const lossAt8k = Math.round(target[last] - today[last])
  const summary =
    (later
      ? `Hearing loss by pitch. At ${targetAge}, the loss grows with pitch, up to ${lossAt8k} dB more than today at 8 kHz.`
      : 'Hearing loss by pitch, today.') +
    (peers ? ` The dashed line is the median for ${sex === 'female' ? 'women' : 'men'} of ${peerAge}.` : '')

  const point = (event: PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.ownerSVGElement?.getBoundingClientRect()
    if (box) setActive(nearestIndex(((event.clientX - box.left) / box.width) * width, frame))
  }
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const step = event.key === 'ArrowRight' ? 1 : -1
    setActive((i) => Math.min(last, Math.max(0, (i ?? START_INDEX) + step)))
  }
  const tooltipX = active === null ? 0 : Math.min(Math.max(xOf(ISO_FREQUENCIES[active], frame), 90), width - 90)

  return (
    <figure className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        {series.map((s) => (
          <li key={s.id} className={cx('flex items-center gap-2', faded(s) && 'opacity-60')}>
            <Swatch series={s} />
            {s.name}
          </li>
        ))}
      </ul>

      <div
        ref={ref}
        role="group"
        aria-label="Hearing loss chart. Use the left and right arrow keys to read each pitch."
        tabIndex={0}
        className="relative rounded-md outline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
        onKeyDown={onKey}
        onFocus={() => setActive((i) => i ?? START_INDEX)}
        onBlur={() => setActive(null)}
      >
        <svg viewBox={`0 0 ${width} ${HEIGHT}`} width={width} height={HEIGHT} className="block max-w-full" role="img" aria-label={summary}>
          {/* Grid: hairlines every 10 dB, octave ticks. */}
          {Array.from({ length: frame.maxDb / 10 + 1 }, (_, i) => i * 10).map((db) => (
            <g key={db}>
              <line x1={frame.left} x2={width - frame.right} y1={yOf(db, frame)} y2={yOf(db, frame)} className="stroke-line" strokeWidth={1} />
              <text x={frame.left - 8} y={yOf(db, frame)} dy="0.32em" textAnchor="end" className="fill-quiet font-mono text-[11px] tabular-nums">
                {db}
              </text>
            </g>
          ))}
          {PITCH_TICKS.map((tick) => (
            <text key={tick.hz} x={xOf(tick.hz, frame)} y={HEIGHT - frame.bottom + 18} textAnchor="middle" className="fill-quiet font-mono text-[11px]">
              {tick.label}
            </text>
          ))}
          <text x={frame.left - 8} y={10} textAnchor="end" className="fill-quiet font-mono text-[10px] uppercase">
            dB
          </text>
          <text x={width - frame.right} y={HEIGHT - 2} textAnchor="end" className="fill-quiet font-mono text-[10px] uppercase">
            Pitch, Hz
          </text>

          {/* What the years take, and what hearing aids give back. */}
          {later && <path d={bandPath(today, aided ? withAids : target, frame)} className="fill-ink/[0.07]" />}
          {later && aided && <path d={bandPath(withAids, target, frame)} className="fill-lever-green/15" />}

          {/* The median goes under the member's lines. */}
          {[...series.filter((s) => s.dashed), ...series.filter((s) => !s.dashed)].map((s) => (
            <path
              key={s.id}
              d={linePath(s.values, frame)}
              className={cx(s.line, 'transition-opacity', faded(s) && 'opacity-35')}
              fill="none"
              strokeWidth={2}
              strokeDasharray={s.dashed ? '6 5' : undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {series
            .filter((s) => !faded(s) && !s.dashed)
            .map((s) =>
              s.values.map((db, i) => (
                <circle
                  key={`${s.id}-${i}`}
                  cx={xOf(ISO_FREQUENCIES[i], frame)}
                  cy={yOf(db, frame)}
                  r={4}
                  className={cx(s.dot, 'stroke-panel')}
                  // Painted under the fill: a 2px ring in the card colour around an 8px dot.
                  strokeWidth={4}
                  paintOrder="stroke"
                />
              )),
            )}

          {endLabels.map((label) => (
            <text key={label.id} x={width - frame.right + 12} y={label.y} dy="0.32em" className="fill-ink text-[13px]">
              {label.name}
            </text>
          ))}

          {active !== null && (
            <line
              x1={xOf(ISO_FREQUENCIES[active], frame)}
              x2={xOf(ISO_FREQUENCIES[active], frame)}
              y1={frame.top}
              y2={HEIGHT - frame.bottom}
              className="stroke-ink/40"
              strokeWidth={1}
            />
          )}
          <rect
            x={frame.left - 12}
            y={0}
            width={width - frame.left - frame.right + 24}
            height={HEIGHT - frame.bottom}
            fill="transparent"
            onPointerMove={point}
            onPointerDown={point}
            onPointerLeave={() => setActive(null)}
          />
        </svg>

        {active !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-line bg-white px-3 py-2 text-sm whitespace-nowrap"
            style={{ left: tooltipX }}
          >
            <p className="font-mono text-[11px] text-quiet uppercase">{pitchLabel(ISO_FREQUENCIES[active])}</p>
            {series.map((s) => (
              <p key={s.id} className="flex items-center gap-2">
                <Swatch series={s} short />
                <span className="font-medium tabular-nums">{Math.round(s.values[active])} dB</span>
                <span className="text-muted">{s.name}</span>
              </p>
            ))}
          </div>
        )}
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-muted underline decoration-ink/25 underline-offset-4 hover:text-ink">
          Show the numbers
        </summary>
        <table className="mt-3 w-full text-left tabular-nums">
          <thead>
            <tr className="font-mono text-[11px] text-quiet uppercase">
              <th className="py-1 font-normal">Pitch</th>
              {series.map((s) => (
                <th key={s.id} className="py-1 text-right font-normal">
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ISO_FREQUENCIES.map((hz, i) => (
              <tr key={hz} className="border-t border-line">
                <td className="py-1.5">{pitchLabel(hz)}</td>
                {series.map((s) => (
                  <td key={s.id} className="py-1.5 text-right">
                    {Math.round(s.values[i])} dB
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
