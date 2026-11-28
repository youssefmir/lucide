// The steps of the check-up, in the top bar of every app page: where you are, and what is done.
// Wide screens get one pill per step; phones get a segmented bar and the step number.

import { TEST_IDS, isTestId, useNavigation } from '../navigation'
import { SCREENS } from '../screens'
import { useCheckup } from '../state/CheckupContext'
import { cx } from '../ui'
import { STEPS, isStepDone } from './steps'

const pill = (active: boolean) =>
  cx(
    'flex items-center gap-2 rounded-full px-3 py-1.5 whitespace-nowrap transition-colors',
    active ? 'bg-ink text-white' : 'text-muted hover:text-ink',
  )

export function StepTracker() {
  const { page, goTo, openTests } = useNavigation()
  const { results } = useCheckup()
  const current = isTestId(page) ? TEST_IDS.indexOf(page) : -1

  return (
    <nav aria-label="Check-up steps" className="flex min-w-0 flex-1 justify-center">
      <ol className="hidden items-center gap-0.5 rounded-full border border-line bg-white/80 p-1 text-sm lg:flex">
        <li>
          <button type="button" onClick={openTests} className={pill(page === 'tests')}>
            All tests
          </button>
        </li>
        {STEPS.map((step, i) => {
          const done = isStepDone(step.id, results)
          const here = page === step.id
          return (
            <li key={step.id}>
              <button
                type="button"
                aria-current={here ? 'step' : undefined}
                onClick={() => goTo(step.id)}
                className={pill(here)}
              >
                <span
                  aria-hidden
                  className={cx(
                    'grid size-5 place-items-center rounded-full font-mono text-[10px]',
                    done ? 'bg-lever-green text-white' : here ? 'bg-white text-ink' : 'bg-panel text-muted',
                  )}
                >
                  {done ? '✓' : i + 1}
                </span>
                {SCREENS[step.id].label}
              </button>
            </li>
          )
        })}
        <li>
          <button type="button" onClick={() => goTo('result')} className={pill(page === 'result')}>
            Result
          </button>
        </li>
      </ol>

      <div className="flex w-full max-w-sm items-center gap-3 lg:hidden">
        <button
          type="button"
          onClick={openTests}
          className="shrink-0 font-mono text-[11px] tracking-wide text-muted uppercase hover:text-ink"
        >
          {page === 'tests' ? 'All tests' : page === 'result' ? 'Result' : `${current + 1} / ${TEST_IDS.length}`}
        </button>
        <div className="flex flex-1 gap-1" aria-hidden>
          {TEST_IDS.map((id, i) => (
            <span
              key={id}
              className={cx(
                'h-1.5 flex-1 rounded-full',
                isStepDone(id, results) ? 'bg-lever-green' : i === current ? 'bg-ink' : 'bg-line',
              )}
            />
          ))}
        </div>
      </div>
    </nav>
  )
}
