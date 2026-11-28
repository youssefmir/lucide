// The priority actions (issue 10): Claude's text on the coded facts of each pathway.
// Each action ends with the doctor to see and what Alan covers, then the button of the Alan
// service, which opens its page (Alan Map opens in the Alan app on a phone), and a link to the
// member's Alan account.

import type { Ref } from 'react'
import { getLever, type LeverStatuses } from '../../levers'
import { Chip, cx, Label, LinkButton, StatusDot } from '../../ui'
import { ALAN_ACCOUNT, ALAN_SERVICE_GUIDES, NEW_TAB } from '../../ui/alan'
import { COVERS_SHORT, formatShare, PATHWAYS, whoToSeeShort, type PathwayAction, type PathwayPlan } from '../../../server/pathways'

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
  const who = whoToSeeShort(action.leverId)
  const covers = COVERS_SHORT[action.leverId]

  return (
    <li className="grid gap-x-8 gap-y-5 border-t border-line py-8 last:border-b lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
      <div className="flex max-w-2xl flex-col gap-3">
        <span className="flex items-center gap-2.5">
          <StatusDot status={statuses[action.leverId]} />
          <Label>
            {String(n).padStart(2, '0')} · {lever.label} · {formatShare(lever.share)}
          </Label>
        </span>
        <h3 className="text-2xl font-medium tracking-[-0.03em] sm:text-[28px]">{action.title}</h3>
        <p className="text-[15px] leading-relaxed font-light text-muted">{action.why}</p>
        <p className="flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
          {who ? (
            <span>
              <span className="text-muted">See </span>
              {who}
            </span>
          ) : (
            <span>No doctor needed</span>
          )}
          {covers === 'Nothing to pay' ? (
            <span>Nothing to pay</span>
          ) : (
            <span>
              <span className="text-muted">Alan covers </span>
              {covers}
            </span>
          )}
        </p>
        <details className="group text-[15px] leading-relaxed font-light text-muted">
          <summary className="w-fit cursor-pointer list-none underline decoration-ink/25 underline-offset-4 hover:text-ink">
            <span className="group-open:hidden">Show the steps</span>
            <span className="hidden group-open:inline">Hide the steps</span>
          </summary>
          <ul className="mt-3 flex flex-col gap-2 text-ink">
            {action.steps.map((step) => (
              <li key={step} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.65em] size-1 shrink-0 rounded-full bg-ink" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3">{pathway.whoToSee}</p>
          <p className="mt-1">{action.alanCovers}</p>
          {guide && (
            <a {...NEW_TAB} href={ALAN_ACCOUNT} className="mt-3 inline-block underline decoration-ink/25 underline-offset-4 hover:text-ink">
              Open my Alan account
            </a>
          )}
        </details>
      </div>
      {action.cta && guide && (
        <LinkButton variant="secondary" href={guide} className="h-auto! min-h-12 py-2 text-left lg:justify-self-end">
          {action.cta}
        </LinkButton>
      )}
    </li>
  )
}
