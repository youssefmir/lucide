// The prevention page, between the landing page and each check: the avatar, then every check as a
// plain list that mirrors the avatar's eight organs, each in its colour and with its state. The
// memory page (#memory) holds the memory check: the watch, the rest of the 14 factors, the summary.

import { useMemo } from 'react'
import { PREVENTION_CHECKS } from '../screens/prevention/checks'
import { AvatarHub } from '../screens/avatar/AvatarHub'
import { ZoneIcon } from '../screens/avatar/icons'
import { ZONES, zoneStates, type Zone, type ZoneId, type ZoneState } from '../screens/avatar/zones'
import { useNavigation } from '../navigation'
import { useAuth } from '../state/AuthContext'
import { useCheckup } from '../state/CheckupContext'
import { Button, cx, reveal } from '../ui'
import { STEPS, isStepDone } from './steps'

const STATE_TEXT: Record<Exclude<ZoneState, 'todo'>, { label: string; dot: string }> = {
  done: { label: 'Done', dot: 'bg-lever-green' },
  act: { label: 'A step to take', dot: 'bg-lever-orange' },
}

/** One line per organ: what its check does, in a few words. */
const DESCRIPTIONS: Record<ZoneId, string> = {
  memory: 'Your activity and ten quick questions on the factors linked to dementia.',
  hearing: 'Pick out digits in noise, then hear a dinner as you could at 70.',
  vision: 'Read a tumbling E from 1 metre, then see a room through a cataract.',
  heart: PREVENTION_CHECKS.find((c) => c.id === 'heart')?.description ?? '',
  bloodSugar: PREVENTION_CHECKS.find((c) => c.id === 'diabetes')?.description ?? '',
  sleep: PREVENTION_CHECKS.find((c) => c.id === 'sleep')?.description ?? '',
  breathing: PREVENTION_CHECKS.find((c) => c.id === 'breathing')?.description ?? '',
  falls: 'A chair test, two questions and a look at your hallway.',
}

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" className="size-5" aria-hidden>
      <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function State({ state }: { state: ZoneState }) {
  if (state === 'todo') return null
  const { label, dot } = STATE_TEXT[state]
  return (
    <span className="flex items-center gap-1.5 text-sm font-normal text-muted">
      <span aria-hidden className={cx('size-2 rounded-full', dot)} />
      {label}
    </span>
  )
}

/** A check in the list: the organ's colour and icon, its name and state, one line, an arrow. */
function CheckRow({ zone, state, onOpen }: { zone: Zone; state: ZoneState; onOpen: () => void }) {
  return (
    <li {...reveal()} className="border-b border-line">
      <button
        type="button"
        onClick={onOpen}
        className="group flex h-full w-full items-center gap-4 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl" style={{ background: `${zone.color}1f`, color: zone.color }}>
          <ZoneIcon name={zone.icon} className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-x-3 text-lg font-medium tracking-[-0.02em]">
            {zone.label}
            <State state={state} />
          </span>
          <span className="leading-snug text-muted">{DESCRIPTIONS[zone.id]}</span>
        </span>
        <span aria-hidden className="text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-ink">
          <Arrow />
        </span>
      </button>
    </li>
  )
}

export function TestsPage() {
  const { fragment, goTo, openMemoryChecks } = useNavigation()
  const { statuses, results, preventionNotes } = useCheckup()
  const states = useMemo(() => zoneStates({ statuses, results, preventionNotes }), [statuses, results, preventionNotes])
  if (fragment === 'memory') return <MemoryChecks />

  function open(zone: Zone) {
    if (zone.target.kind === 'memory') openMemoryChecks()
    else goTo(zone.target.id, zone.target.fragment)
  }

  return (
    <section className="mx-auto w-full max-w-6xl pt-6 pb-16 sm:pt-10">
      <h1 className="text-[32px] leading-[1.08] font-medium tracking-[-0.04em] sm:text-[44px]">What you can change</h1>
      <p className="mt-4 max-w-xl text-base text-muted">Each check looks at one thing you can act on and ends with one next step.</p>
      <AvatarHub />
      <h2 className="mt-20 text-2xl font-medium tracking-[-0.03em] sm:text-[28px]">Every check</h2>
      <ul className="mt-4 grid border-t border-line sm:grid-cols-2 sm:gap-x-12">
        {ZONES.map((zone) => (
          <CheckRow key={zone.id} zone={zone} state={states[zone.id]} onOpen={() => open(zone)} />
        ))}
      </ul>
    </section>
  )
}

/** The memory check: the watch and the rest of the 14 factors, then the summary of all 14. */
function MemoryChecks() {
  const { goTo, openTests } = useNavigation()
  const { results } = useCheckup()
  const { user } = useAuth()
  const hasDemoWatch = !!user?.demo
  const memory = ZONES.find((zone) => zone.id === 'memory')!
  const steps = STEPS.filter((step) => step.id === 'watch' || step.id === 'questionnaire')
  const counted = steps.filter((step) => hasDemoWatch || step.id !== 'watch')
  const done = counted.filter((step) => isStepDone(step.id, results)).length
  const next = counted.find((step) => !isStepDone(step.id, results))?.id

  return (
    <section className="mx-auto w-full max-w-4xl pt-6 pb-16 sm:pt-10">
      <Button variant="link" onClick={openTests}>
        ← Prevention
      </Button>
      <div className="mt-6 flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl" style={{ background: `${memory.color}1f`, color: memory.color }}>
          <ZoneIcon name={memory.icon} className="size-7" />
        </span>
        <h1 className="text-[32px] leading-[1.08] font-medium tracking-[-0.04em] sm:text-[44px]">Memory</h1>
      </div>
      <p {...reveal(200)} className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
        Nearly half of dementia cases are linked to 14 factors you can change. Start with your activity and the ones you answer in a tap.
      </p>
      <p className="mt-6 text-sm text-muted">
        <span className="text-2xl font-medium tracking-[-0.03em] text-ink tabular-nums">{done}</span> of {counted.length} done
      </p>

      <ol className="mt-4 border-t border-line">
        {steps.map((step) => {
          const isDone = isStepDone(step.id, results)
          return (
            <li key={step.id} {...reveal()} className="border-b border-line">
              <button
                type="button"
                onClick={() => goTo(step.id)}
                className="group flex w-full items-center gap-4 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-x-3 text-xl font-medium tracking-[-0.02em]">
                    {step.id === 'questionnaire' ? 'Ten quick questions' : step.title}
                    {isDone ? <State state="done" /> : step.id === next && <span className="text-sm font-normal text-muted">Next</span>}
                  </span>
                  <span className="leading-snug text-muted">
                    {step.id === 'watch' && !hasDemoWatch ? 'Review activity if you have a watch, or connect one in your profile.' : step.text}
                  </span>
                </span>
                <span aria-hidden className="text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-ink">
                  <Arrow />
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <button
        type="button"
        onClick={() => goTo('result')}
        className="group mt-8 flex w-full items-center justify-between gap-6 rounded-[24px] bg-ink p-6 text-left text-white"
      >
        <span>
          <span className="block text-2xl font-medium tracking-[-0.03em]">See your 14 factors</span>
          <span className="mt-1 block leading-relaxed text-white/70">The 3 things to do first, and what Alan covers. Hearing and vision count among them.</span>
        </span>
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:translate-x-1">
          <Arrow />
        </span>
      </button>

      <p className="mt-6 text-muted">
        Hearing and vision are two of the 14 factors, with their own checks:{' '}
        <button type="button" className="underline decoration-ink/25 underline-offset-4 hover:text-ink" onClick={() => goTo('hearing-test')}>
          Hearing
        </button>{' '}
        and{' '}
        <button type="button" className="underline decoration-ink/25 underline-offset-4 hover:text-ink" onClick={() => goTo('vision')}>
          Vision
        </button>
        .
      </p>
    </section>
  )
}
