// The 14-lever circle (issue 09), in hand-written SVG.
//
// The whole circle is every case of dementia. The 14 levers take 45.3 % of it, one arc each,
// sized by its share and coloured by its status; the rest is a thin neutral arc, the other
// factors. Arcs draw in when the circle comes into view, and change colour as the levers are
// filled in. Small and grey, the same circle sits on the Welcome screen (MiniLeverCircle).
//
// Colour is never alone: the legend counts each status, and the lever list next to the circle
// (LeverPanel) names every lever with its share and status. Taps on the arcs are a shortcut;
// the list is the keyboard and screen-reader way in.

import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { getLever, TOTAL_SHARE, type LeverId, type LeverStatus, type LeverStatuses } from '../../levers'
import { cx, Label } from '../../ui'
import { formatShare } from '../../../server/pathways'
import { arcPath, circleSegments, gapAngle, inset, midAngle, polar, sectorPath, type SegmentId } from './circle'

const SIZE = 360
const C = SIZE / 2
/** Middle of the ring. */
const R = 132
/** Thickness of a lever arc, and how much the selected one grows. */
const RING = 36
const LIFT = 8
/** Thickness of the other factors' arc: a quiet track. */
const TRACK = 4
/** A 2 px gap of white between neighbouring arcs. */
const GAP = gapAngle(2, R)

const SEGMENTS = circleSegments()

export const STATUS_WORDS: Record<LeverStatus, string> = {
  orange: 'Act on it',
  green: 'Fine',
  unknown: 'Unknown',
}

const STROKE: Record<LeverStatus, string> = {
  orange: 'stroke-lever-orange',
  green: 'stroke-lever-green',
  unknown: 'stroke-lever-unknown',
}

/** "45 %", the share of dementia cases linked to the 14 levers. */
export const LEVERS_SHARE = `${Math.round(TOTAL_SHARE)}\u00a0%`

export function countStatuses(statuses: Partial<LeverStatuses>): Record<LeverStatus, number> {
  const counts = { orange: 0, green: 0, unknown: 0 }
  for (const segment of SEGMENTS) {
    if (segment.id !== 'other') counts[statuses[segment.id] ?? 'unknown']++
  }
  return counts
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    setReduced(query.matches)
    const onChange = () => setReduced(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return reduced
}

/** True once the element has been on screen: the arcs draw in then, not at page load. */
function useSeen(ref: RefObject<Element | null>): boolean {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element || seen) return
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true)
          observer.disconnect()
        }
      },
      { threshold: 0.35 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, seen])
  return seen
}

export interface LeverCircleProps {
  /** Missing levers count as unknown: grey. */
  statuses?: Partial<LeverStatuses>
  /** full: the result screen, with taps and labels. mini: the Welcome screen, a still, small circle. */
  variant?: 'full' | 'mini'
  selected?: SegmentId | null
  /** Called with the tapped arc, or null when the selected arc is tapped again. */
  onSelect?: (id: SegmentId | null) => void
  /** The priority actions, numbered 01 to 03 next to their arcs. */
  priorities?: readonly LeverId[]
  className?: string
}

export function LeverCircle({
  statuses = {},
  variant = 'full',
  selected = null,
  onSelect,
  priorities = [],
  className,
}: LeverCircleProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const seen = useSeen(svgRef)
  const reduced = usePrefersReducedMotion()
  const [hovered, setHovered] = useState<SegmentId | null>(null)
  const trackLabelId = useId()
  const full = variant === 'full'
  const drawn = seen || reduced
  const focus = full ? (hovered ?? selected) : null
  const counts = countStatuses(statuses)

  const summary = `The circle stands for every case of dementia. ${LEVERS_SHARE} of cases are linked to 14 levers you can change: ${counts.orange} to act on, ${counts.green} fine, ${counts.unknown} unknown.`

  return (
    <div className={cx('relative aspect-square shrink-0', full ? 'w-full max-w-[26rem]' : 'w-40', className)}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="absolute inset-0 size-full overflow-visible"
        role="img"
        aria-label={summary}
      >
        {SEGMENTS.map((segment, i) => {
          const { start, end } = inset(segment, GAP)
          const other = segment.id === 'other'
          const status = other ? null : (statuses[segment.id as LeverId] ?? 'unknown')
          const lifted = full && focus === segment.id
          const dimmed = full && selected !== null && selected !== segment.id
          const delay = reduced ? 0 : i * 45
          return (
            <path
              key={segment.id}
              d={arcPath(C, C, R, start, end)}
              fill="none"
              pathLength={1}
              strokeDasharray="1 1"
              className={status ? STROKE[status] : lifted ? 'stroke-quiet' : 'stroke-line'}
              style={{
                strokeDashoffset: drawn ? 0 : 1,
                strokeWidth: other ? TRACK + (lifted ? 2 : 0) : RING + (lifted ? LIFT : 0),
                opacity: dimmed ? 0.3 : 1,
                transition: reduced
                  ? 'none'
                  : `stroke-dashoffset 800ms cubic-bezier(0.2, 0.7, 0.2, 1) ${delay}ms, stroke 600ms ease ${delay}ms, stroke-width 200ms ease, opacity 200ms ease`,
              }}
            />
          )
        })}

        {full && (
          <>
            {/* The label of the other factors, along their arc. */}
            <path id={trackLabelId} d={arcPath(C, C, R + 10, 250, 350)} fill="none" />
            <text className="fill-quiet font-mono text-[10px] tracking-wide">
              <textPath href={`#${trackLabelId}`} startOffset="50%" textAnchor="middle">
                OTHER FACTORS: AGE, GENES, UNKNOWN
              </textPath>
            </text>

            {/* 01 to 03: the priority actions, next to their arcs. */}
            {priorities.map((id, i) => {
              const segment = SEGMENTS.find((s) => s.id === id)
              if (!segment) return null
              const [x, y] = polar(C, C, R + RING / 2 + LIFT + 10, midAngle(segment))
              return (
                <text
                  key={id}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-ink font-mono text-[11px]"
                  style={{ opacity: drawn ? 1 : 0, transition: reduced ? 'none' : 'opacity 400ms ease 900ms' }}
                >
                  {String(i + 1).padStart(2, '0')}
                </text>
              )
            })}

            {/* Hit areas, bigger than the arcs. Mouse and touch only: the lever list is the keyboard way. */}
            {onSelect && (
              <g aria-hidden="true">
                {SEGMENTS.map((segment) => (
                  <path
                    key={segment.id}
                    d={sectorPath(C, C, R - RING / 2 - 14, R + RING / 2 + 26, segment.start, segment.end)}
                    fill="transparent"
                    className="cursor-pointer"
                    onClick={() => onSelect(selected === segment.id ? null : segment.id)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(segment.id)}
                    onPointerLeave={() => setHovered((h) => (h === segment.id ? null : h))}
                  />
                ))}
              </g>
            )}
          </>
        )}
      </svg>

      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        {full ? <CircleCentre focus={focus} statuses={statuses} /> : (
          <p className="text-2xl font-medium tracking-[-0.04em]">{LEVERS_SHARE}</p>
        )}
      </div>
    </div>
  )
}

/** The middle of the circle: 45 %, or the lever under the finger. */
function CircleCentre({ focus, statuses }: { focus: SegmentId | null; statuses: Partial<LeverStatuses> }) {
  if (focus === 'other') {
    return (
      <div className="flex max-w-[11rem] flex-col items-center gap-2" aria-hidden="true">
        <Label>Other factors</Label>
        <p className="text-xl leading-tight font-medium tracking-[-0.03em]">Age, genes and the unknown</p>
      </div>
    )
  }
  if (focus) {
    const lever = getLever(focus)
    const status = statuses[focus] ?? 'unknown'
    return (
      <div className="flex max-w-[12rem] flex-col items-center gap-1.5" aria-hidden="true">
        <Label>{STATUS_WORDS[status]}</Label>
        <p className="text-5xl font-medium tracking-[-0.04em]">{formatShare(lever.share)}</p>
        <p className="text-[15px] leading-snug font-light text-muted">{lever.label}</p>
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-2" aria-hidden="true">
      <p className="text-6xl font-medium tracking-[-0.05em] sm:text-7xl">{LEVERS_SHARE}</p>
      <Label>14 levers you can change</Label>
    </div>
  )
}

/** The Welcome screen's circle: small, every lever grey until the check-up fills them in. */
export function MiniLeverCircle({
  statuses,
  className,
}: {
  statuses?: Partial<LeverStatuses>
  className?: string
}) {
  return <LeverCircle variant="mini" statuses={statuses} className={className} />
}

/** What each colour means, with the count of levers: colour is never the only cue. */
export function CircleLegend({ statuses }: { statuses: Partial<LeverStatuses> }) {
  const counts = countStatuses(statuses)
  const swatch: Record<LeverStatus, string> = {
    orange: 'bg-lever-orange',
    green: 'bg-lever-green',
    unknown: 'bg-lever-unknown',
  }
  return (
    <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
      {(['orange', 'green', 'unknown'] as const).map((status) => (
        <li key={status} className="flex items-center gap-2">
          <span aria-hidden="true" className={cx('h-2.5 w-4 rounded-[3px]', swatch[status])} />
          <Label>
            {STATUS_WORDS[status]} · {counts[status]}
          </Label>
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-1 w-4 rounded-full bg-line" />
        <Label>Other factors</Label>
      </li>
    </ul>
  )
}
