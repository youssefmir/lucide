// Small pieces shared by the steps of the hearing test, in the style of src/ui/.
import type { ReactNode } from 'react'
import type { LeverStatus } from './adapter'
import { cx } from '../../ui'

const DOT = { green: 'bg-lever-green', orange: 'bg-lever-orange', unknown: 'bg-lever-unknown' } as const

/** A status dot that screen readers skip: the text next to it says the same thing. */
export function Dot({ status, className }: { status: LeverStatus; className?: string }) {
  return <span aria-hidden className={cx('inline-block size-2.5 shrink-0 rounded-full', DOT[status], className)} />
}

/** A step's title and its explanation. */
export function StepTitle({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-3xl leading-tight font-medium tracking-[-0.03em] text-balance">{title}</h3>
      {children && <p className="text-[15px] leading-relaxed font-light text-muted">{children}</p>}
    </div>
  )
}

/** A message with an orange dot: something to fix before going on. */
export function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex gap-3 text-[15px] leading-relaxed">
      <Dot status="orange" className="mt-[0.45em]" />
      <span>{children}</span>
    </p>
  )
}
