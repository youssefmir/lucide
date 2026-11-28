// The list of tests, between the landing page and each test page: an app dashboard, one tile per test.

import { PREVENTION_CHECKS } from '../screens/prevention/checks'
import { AvatarHub } from '../screens/avatar/AvatarHub'
import { useNavigation } from '../navigation'
import { useAuth } from '../state/AuthContext'
import { useCheckup } from '../state/CheckupContext'
import { Button, Chip, Label, StatusDot, cx, reveal } from '../ui'
import { STEPS, isStepDone, progress } from './steps'

const PREVENTION_ART = {
  heart: '/images/health-checks/heart.webp',
  diabetes: '/images/health-checks/diabetes.webp',
  sleep: '/images/health-checks/sleep.webp',
  breathing: '/images/health-checks/breathing.webp',
} satisfies Record<(typeof PREVENTION_CHECKS)[number]['id'], string>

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

interface HealthCheckCardProps {
  title: string
  description: string
  artwork: string
  onOpen: () => void
}

function HealthCheckCard({ title, description, artwork, onOpen }: HealthCheckCardProps) {
  return (
    <li {...reveal()}>
      <button
        type="button"
        onClick={onOpen}
        className="health-check-card group relative isolate flex h-full min-h-52 w-full flex-col items-start overflow-hidden rounded-[24px] border border-line p-6 text-left transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
      >
        <img
          src={artwork}
          alt=""
          decoding="async"
          className="pointer-events-none absolute inset-0 -z-20 h-full w-full select-none object-cover object-right motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
        />
        <span aria-hidden className="health-check-card-veil pointer-events-none absolute inset-0 -z-10" />
        <span className="max-w-[62%] text-2xl font-medium tracking-[-0.03em]">{title}</span>
        <span className="mt-2 max-w-[58%] text-base leading-snug text-muted">{description}</span>
        <span className="mt-auto self-end pt-3"><ArrowDisc /></span>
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
      <h2 className="mt-16 text-2xl font-medium tracking-[-0.03em]">All checks</h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HealthCheckCard
          title="Memory and senses"
          description="Keep hearing and seeing well, and act on the factors linked to dementia."
          artwork="/images/health-checks/memory.webp"
          onOpen={openMemoryChecks}
        />
        <HealthCheckCard
          title="Falls and mobility"
          description="Clear the path before you trip, and keep your legs strong."
          artwork="/images/health-checks/mobility-standing.webp"
          onOpen={() => goTo('fall-prevention')}
        />
        {PREVENTION_CHECKS.map(({ id, title, description }) => (
          <HealthCheckCard key={id} title={title} description={description} artwork={PREVENTION_ART[id]} onOpen={() => goTo('prevention', id)} />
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
