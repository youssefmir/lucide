// Small controls of the simulator, in the look of src/ui: pills, hairlines, a black button
// with a white square.

import type { ReactNode } from 'react'
import { cx } from '../../ui'

/** The primary button of src/ui, with a play or pause icon in its white square. */
export function PlayButton({
  playing,
  disabled,
  onClick,
  children,
}: {
  playing: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'inline-flex h-13 items-center gap-3 self-start rounded-xl bg-ink pr-6 pl-1 text-base text-white transition-colors',
        'hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink disabled:opacity-40',
      )}
    >
      <span className="grid size-11 place-items-center rounded-[10px] bg-white text-ink">
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
          {playing ? (
            <path d="M4.5 3h2.5v10H4.5zM9 3h2.5v10H9z" fill="currentColor" />
          ) : (
            <path d="M5 2.8v10.4L13.2 8z" fill="currentColor" />
          )}
        </svg>
      </span>
      {children}
    </button>
  )
}

/** Two or more pills, one of them chosen. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex self-start rounded-full border border-line bg-pill p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={cx(
            'h-11 rounded-full px-5 text-sm tracking-[0.02em] transition-colors',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
            option.value === value ? 'bg-ink text-white' : 'text-muted hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/** An on/off switch, the whole row being the tap target. */
export function Switch({
  checked,
  onChange,
  children,
  hint,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  children: ReactNode
  hint?: ReactNode
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-2xl border border-line bg-pill px-5 py-3.5 text-left transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <span className="flex flex-col">
        <span className="text-base font-medium">{children}</span>
        {hint && <span className="text-sm font-light text-muted">{hint}</span>}
      </span>
      <span
        aria-hidden
        className={cx(
          'relative h-7 w-12 shrink-0 rounded-full transition-colors',
          checked ? 'bg-lever-green' : 'bg-lever-unknown',
        )}
      >
        <span
          className={cx(
            'absolute top-1 left-1 size-5 rounded-full bg-white transition-transform',
            checked && 'translate-x-5',
          )}
        />
      </span>
    </button>
  )
}
