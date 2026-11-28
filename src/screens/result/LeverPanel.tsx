// Next to the circle: the 14 levers as a list (the circle's table view, and its keyboard way in),
// or the lever that was tapped: its share, its status, what Lucide measured, and the source.

import { useEffect, useRef } from 'react'
import { getLever, TOTAL_SHARE, type LeverId, type LeverStatuses } from '../../levers'
import { Button, cx, Label, StatusDot } from '../../ui'
import {
  describeMeasurement,
  formatShare,
  LIFE_STAGES,
  METHODS,
  shareSentence,
  type PathwayResults,
} from '../../../server/pathways'
import { circleSegments, type SegmentId } from './circle'
import { STATUS_WORDS } from './LeverCircle'

const LEVER_SEGMENTS = circleSegments().filter((s) => s.id !== 'other')

interface PanelProps {
  selected: SegmentId | null
  onSelect: (id: SegmentId | null) => void
  statuses: LeverStatuses
  results: PathwayResults
  priorities: readonly LeverId[]
  onShowPlan: () => void
}

export function LeverPanel(props: PanelProps) {
  const { selected } = props
  if (selected === 'other') return <OtherFactors onBack={() => props.onSelect(null)} />
  if (selected) return <LeverDetail {...props} id={selected} />
  return <LeverList {...props} />
}

function LeverList({ selected, onSelect, statuses }: PanelProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <Label className="text-ink">The 14 levers</Label>
        <Label>Share of cases</Label>
      </div>
      <ol className="mt-3">
        {LEVER_SEGMENTS.map((segment) => {
          const lever = getLever(segment.id as LeverId)
          const status = statuses[lever.id]
          return (
            <li key={lever.id} className="border-t border-line first:border-t-0">
              <button
                type="button"
                onClick={() => onSelect(lever.id)}
                aria-pressed={selected === lever.id}
                className={cx(
                  'grid min-h-12 w-full grid-cols-[auto_1fr_auto] items-center gap-x-3 py-2.5 text-left',
                  'rounded-lg transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-ink',
                )}
              >
                <StatusDot status={status} />
                <span className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-[15px]">{lever.label}</span>
                  <span className="font-mono text-[11px] tracking-wide text-quiet uppercase">{STATUS_WORDS[status]}</span>
                </span>
                <span className="font-mono text-xs text-muted tabular-nums">{formatShare(lever.share)}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function useFocusOnOpen<T extends HTMLElement>(key: string) {
  const ref = useRef<T>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [key])
  return ref
}

function LeverDetail({ id, onSelect, statuses, results, priorities, onShowPlan }: PanelProps & { id: LeverId }) {
  const lever = getLever(id)
  const status = statuses[id]
  const rank = priorities.indexOf(id)
  const heading = useFocusOnOpen<HTMLHeadingElement>(id)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-2.5">
          <StatusDot status={status} />
          <Label className="text-ink">{STATUS_WORDS[status]}</Label>
        </span>
        <Button variant="link" onClick={() => onSelect(null)}>
          All 14 levers
        </Button>
      </div>
      <div>
        <h3 ref={heading} tabIndex={-1} className="text-3xl font-medium tracking-[-0.03em] outline-none">
          {lever.label}
        </h3>
        <p className="mt-2 text-[15px] leading-relaxed font-light text-muted">
          {shareSentence(id)} {LIFE_STAGES[lever.lifeStage]}
        </p>
      </div>
      <dl className="flex flex-col gap-4 text-[15px] leading-relaxed">
        <div>
          <dt>
            <Label>What Lucide measured</Label>
          </dt>
          <dd className="mt-1">{describeMeasurement(id, status, results)}</dd>
        </div>
        <div>
          <dt>
            <Label>How</Label>
          </dt>
          <dd className="mt-1 font-light text-muted">{METHODS[id]}</dd>
        </div>
        <div>
          <dt>
            <Label>Source of the share</Label>
          </dt>
          <dd className="mt-1 font-light text-muted">{lever.source}</dd>
        </div>
      </dl>
      {rank >= 0 && (
        <div>
          <Button variant="secondary" onClick={onShowPlan}>
            See step {String(rank + 1).padStart(2, '0')} of your plan
          </Button>
        </div>
      )}
    </div>
  )
}

function OtherFactors({ onBack }: { onBack: () => void }) {
  const heading = useFocusOnOpen<HTMLHeadingElement>('other')
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <Label className="text-ink">Other factors</Label>
        <Button variant="link" onClick={onBack}>
          All 14 levers
        </Button>
      </div>
      <div>
        <h3 ref={heading} tabIndex={-1} className="text-3xl font-medium tracking-[-0.03em] outline-none">
          Age, genes and the unknown
        </h3>
        <p className="mt-2 text-[15px] leading-relaxed font-light text-muted">
          The rest of the circle is what you can't change, like age and genes, and what research hasn't explained
          yet. The 14 levers together are linked to {formatShare(TOTAL_SHARE)} of dementia cases.
        </p>
      </div>
      <dl className="text-[15px] leading-relaxed">
        <dt>
          <Label>Source</Label>
        </dt>
        <dd className="mt-1 font-light text-muted">{getLever('hearing').source}</dd>
      </dl>
    </div>
  )
}
