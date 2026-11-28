// The prevention page, between the landing page and each check: the avatar, then every check as a plain list.

import { PREVENTION_CHECKS } from '../screens/prevention/checks'
import { AvatarHub } from '../screens/avatar/AvatarHub'
import { useNavigation } from '../navigation'
import { useAuth } from '../state/AuthContext'
import { useCheckup } from '../state/CheckupContext'
import { Button, Chip, Label, StatusDot, cx, reveal } from '../ui'
import { STEPS, isStepDone, progress } from './steps'

function ArrowDisc({ dark }: { dark?: boolean }) {
  return (
    <span
      aria-hidden
      className={cx(
        'grid size-10 shrink-0 place-items-center rounded-full transition-transform duration-300 group-hover:translate-x-1',
        dark ? 'bg-white text-ink' : 'bg-ink text-white',
      )}
    >
      <svg viewBox="0 0 16 16" className="size-4">
        <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

interface CheckRowProps {
  title: string
  description: string
  onOpen: () => void
}

/** A check in the list: a row between hairlines, no box. The arrow moves on hover. */
function CheckRow({ title, description, onOpen }: CheckRowProps) {
  return (
    <li {...reveal()} className="border-b border-line">
      <button
        type="button"
        onClick={onOpen}
        className="group flex h-full w-full items-center justify-between gap-6 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
      >
        <span className="flex flex-col gap-1">
          <span className="text-lg font-medium tracking-[-0.02em]">{title}</span>
          <span className="leading-snug text-muted">{description}</span>
        </span>
        <span aria-hidden className="text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-ink">
          <svg viewBox="0 0 16 16" className="size-5">
            <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
    </li>
  )
}

export function TestsPage() {
  const { fragment, goTo, openMemoryChecks } = useNavigation()
  if (fragment === 'memory') return <MemoryChecks />

  return (
    <section className="mx-auto w-full max-w-6xl pt-6 pb-16 sm:pt-10">
      <h1 className="text-[32px] leading-[1.08] font-medium tracking-[-0.04em] sm:text-[44px]">What you can change</h1>
      <p className="mt-4 max-w-xl text-base text-muted">Each check looks at one thing you can act on and ends with one next step.</p>
      <AvatarHub />
      <h2 className="mt-20 text-2xl font-medium tracking-[-0.03em] sm:text-[28px]">Every check</h2>
      <ul className="mt-4 grid border-t border-line sm:grid-cols-2 sm:gap-x-12">
        <CheckRow
          title="Memory and senses"
          description="Keep hearing and seeing well, and act on the factors linked to dementia."
          onOpen={openMemoryChecks}
        />
        <CheckRow
          title="Falls and mobility"
          description="Clear the path before you trip, and keep your legs strong."
          onOpen={() => goTo('fall-prevention')}
        />
        {PREVENTION_CHECKS.map(({ id, title, description }) => (
          <CheckRow key={id} title={title} description={description} onOpen={() => goTo('prevention', id)} />
        ))}
      </ul>
    </section>
  )
}

function MemoryChecks() {
  const { goTo, openTests } = useNavigation()
  const { results, statuses } = useCheckup()
  const { user } = useAuth()
  const hasDemoWatch = !!user?.demo
  const { done, total, next } = progress(results, hasDemoWatch)

  return (
    <section className="mx-auto w-full max-w-6xl pt-6 pb-16 sm:pt-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Button variant="link" onClick={openTests}>← Prevention</Button>
          <h1 className="mt-4 text-[32px] leading-[1.08] font-medium tracking-[-0.04em] text-balance sm:text-[44px]">
            <span {...reveal(60)} className="block text-quiet">
              Memory and senses
            </span>
          </h1>
          <p {...reveal(300)} className="mt-4 max-w-xl text-base leading-relaxed font-light text-muted">
            Nearly half of dementia cases are linked to 14 factors you can change. Start with the ones you can measure here.
          </p>
        </div>
        <div {...reveal(300)} className="w-full max-w-xs">
          <p className="text-sm text-muted">
            <span className="text-2xl font-medium tracking-[-0.03em] text-ink">{done}</span> of {total} done
          </p>
          <div className="mt-2 flex gap-1" aria-hidden>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={cx('h-1.5 flex-1 rounded-full', i < done ? 'bg-lever-green' : 'bg-line')} />
            ))}
          </div>
        </div>
      </div>

      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((step, i) => {
          const isDone = isStepDone(step.id, results)
          const isNext = step.id === next
          return (
            <li key={step.id} {...reveal(120 + i * 70)}>
              <button
                type="button"
                onClick={() => goTo(step.id)}
                className={cx(
                  'group flex h-full w-full flex-col rounded-[24px] border bg-white p-6 text-left transition-colors',
                  isNext ? 'border-ink' : 'border-line hover:border-ink',
                )}
              >
                <span className="flex items-center justify-between gap-3">
                  <Label>{String(i + 1).padStart(2, '0')}</Label>
                  {isDone ? (
                    <span className="flex items-center gap-2 font-mono text-[11px] tracking-wide uppercase">
                      {step.lever && <StatusDot status={statuses[step.lever]} />}
                      Done
                    </span>
                  ) : (
                    isNext && <Chip>Next</Chip>
                  )}
                </span>
                <span className="mt-8 text-2xl font-medium tracking-[-0.03em]">{step.title}</span>
                <span className="mt-2 text-[15px] leading-relaxed font-light text-muted">{step.id === 'watch' && !hasDemoWatch ? 'Review activity if you have a watch, or start with hearing.' : step.text}</span>
                <span className="mt-auto flex items-end justify-between gap-3 pt-8">
                  <Chip>{step.id === 'watch' && !hasDemoWatch ? 'Optional' : step.needs}</Chip>
                  <ArrowDisc />
                </span>
              </button>
            </li>
          )
        })}

        <li {...reveal(120 + STEPS.length * 70)}>
          <button
            type="button"
            onClick={() => goTo('result')}
            className="group flex h-full w-full flex-col rounded-[24px] bg-ink p-6 text-left text-white"
          >
            <Label className="text-white/60">Your summary</Label>
            <span className="mt-8 text-2xl font-medium tracking-[-0.03em]">See your 14 levers</span>
            <span className="mt-2 text-[15px] leading-relaxed font-light text-white/70">
              The 3 things to do first, and what Alan covers. The levers you skip stay grey.
            </span>
            <span className="mt-auto flex justify-end pt-8">
              <ArrowDisc dark />
            </span>
          </button>
        </li>
      </ol>
    </section>
  )
}
