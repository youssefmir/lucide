import type { ReactNode } from 'react'
import { AlanLinks, ALAN_MO } from '../../ui/alan'

export const fieldClass = 'min-h-12 w-full rounded-xl border border-line bg-white px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

/** What to do next, then the way to a doctor through Alan. No box: a hairline above. */
export function CareNote({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-4 border-t border-line pt-5">
      <div role="status" className="space-y-2 text-lg">{children}</div>
      <AlanLinks guide={ALAN_MO} label="Mo and the Alan Clinic" />
    </div>
  )
}
