// The priority actions (issue 10): Claude's text on the coded facts of each pathway.
// Each action ends with the doctor to see and what Alan covers, then the button of the Alan
// service, which opens its page (Alan Map opens in the Alan app on a phone), and a link to the
// member's Alan account.

import type { Ref } from 'react'
import { getLever, type LeverStatuses } from '../../levers'
import { Chip, cx, Label, LinkButton, NumberedItem, StatusDot } from '../../ui'
import { ALAN_ACCOUNT, ALAN_SERVICE_GUIDES, NEW_TAB } from '../../ui/alan'
import { formatShare, PATHWAYS, type PathwayAction, type PathwayPlan } from '../../../server/pathways'

export function Plan({
  plan,
  loading,
  statuses,
  listRef,
}: {
  plan: PathwayPlan
  loading: boolean
  statuses: LeverStatuses
  listRef?: Ref<HTMLDivElement>
}) {
  if (plan.actions.length === 0) {
    return (
      <div className="flex flex-col gap-3 border-t border-line pt-8">
        <Label className="text-ink">Your plan</Label>
        <p className="max-w-2xl text-2xl font-medium tracking-[-0.03em]">{plan.headline}</p>
        <p className="max-w-2xl text-[15px] leading-relaxed font-light text-muted">
          Nothing to act on today. Run the check-up again next year.
        </p>
      </div>
    )
  }

  return (
    <div ref={listRef} className="flex scroll-mt-24 flex-col gap-6">
      <div className="flex min-h-8 flex-wrap items-center gap-3" aria-live="polite">
        <Label className="text-ink">Your plan</Label>
        {loading ? (
          <Label className="animate-pulse">Writing your plan…</Label>
        ) : (
          plan.source === 'claude' && <Chip>Written by Claude from your results</Chip>
        )}
      </div>
      <p className="max-w-3xl text-2xl leading-tight font-medium tracking-[-0.03em] text-balance sm:text-[32px]">
        {plan.headline}
      </p>
      <ol aria-busy={loading} className={cx('transition-opacity duration-300', loading && 'opacity-45')}>
        {plan.actions.map((action, i) => (
          <PlanItem key={action.leverId} n={i + 1} action={action} statuses={statuses} />
        ))}
      </ol>
    </div>
  )
}

function PlanItem({ n, action, statuses }: { n: number; action: PathwayAction; statuses: LeverStatuses }) {
  const lever = getLever(action.leverId)
  const pathway = PATHWAYS[action.leverId]
  const guide = ALAN_SERVICE_GUIDES[pathway.service]

  return (
    <NumberedItem
      n={n}
      title={
        <span className="flex flex-col gap-2.5">
          <span className="flex items-center gap-2.5">
            <StatusDot status={statuses[action.leverId]} />
            <Label>
              {lever.label} · {formatShare(lever.share)} of cases
            </Label>
          </span>
          <span className="text-2xl tracking-[-0.03em] sm:text-[28px]">{action.title}</span>
        </span>
      }
    >
      <div className="mt-3 grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12">
        <div className="flex flex-col gap-4">
          <p>{action.why}</p>
          <ul className="flex flex-col gap-2.5 text-ink">
            {action.steps.map((step) => (
              <li key={step} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-ink" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-5 rounded-[20px] border border-line bg-panel p-6 text-ink">
          <div>
            <Label>Who to see</Label>
            <p className="mt-1.5">{pathway.whoToSee}</p>
          </div>
          <div>
            <Label>What Alan covers</Label>
            <p className="mt-1.5">{action.alanCovers}</p>
          </div>
          {action.cta && guide && (
            <div className="flex flex-col items-start gap-3">
              <LinkButton href={guide} className="h-auto! min-h-13 py-1 text-left">
                {action.cta}
              </LinkButton>
              <a
                {...NEW_TAB}
                href={ALAN_ACCOUNT}
                className="text-sm text-muted underline decoration-line underline-offset-4 hover:text-ink"
              >
                Open my Alan account
              </a>
            </div>
          )}
        </div>
      </div>
    </NumberedItem>
  )
}
