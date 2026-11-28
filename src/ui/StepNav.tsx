// The steps of a guided check, above its one screen: every step by name on a wide screen, the current
// one on a phone, and a bar that fills as the member moves on. A step can be opened directly.

import { cx } from '.'

export function StepNav<T extends string>({ steps, current, onSelect, label }: {
  steps: readonly { id: T; name: string }[]
  current: T
  onSelect: (id: T) => void
  label: string
}) {
  const index = Math.max(0, steps.findIndex((step) => step.id === current))
  return (
    <nav aria-label={label}>
      <p className="text-sm sm:hidden">
        <span className="font-medium">{steps[index]?.name}</span>
        <span className="text-muted">
          , step {index + 1} of {steps.length}
        </span>
      </p>
      <ol className="hidden flex-wrap gap-x-6 gap-y-2 text-sm sm:flex">
        {steps.map((step, i) => (
          <li key={step.id}>
            <button
              type="button"
              onClick={() => onSelect(step.id)}
              aria-current={step.id === current ? 'step' : undefined}
              className={cx('min-h-8 transition-colors', step.id === current ? 'font-medium text-ink' : 'text-muted hover:text-ink')}
            >
              <span className="tabular-nums">{i + 1}</span> {step.name}
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
      </div>
    </nav>
  )
}
