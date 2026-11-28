// An answer as a full-width row between hairlines, with a radio mark: the way every one-question
// screen offers its answers (questionnaire, diabetes check, falls check). Big targets, no pills.

import type { ReactNode } from 'react'
import { cx } from '.'

export function OptionRow({ label, selected, onSelect }: { label: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cx(
        'flex min-h-14 w-full items-center justify-between gap-4 border-b border-line py-3 text-left text-lg transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
        selected ? 'text-ink' : 'text-ink/80 hover:text-ink',
      )}
    >
      {label}
      <span
        aria-hidden
        className={cx('size-5 shrink-0 rounded-full border-2 transition-colors', selected ? 'border-ink bg-ink shadow-[inset_0_0_0_3px_#fff]' : 'border-line')}
      />
    </button>
  )
}

/** The rows of one question, under a hairline. */
export function OptionList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div role="group" aria-label={label} className="border-t border-line">
      {children}
    </div>
  )
}
