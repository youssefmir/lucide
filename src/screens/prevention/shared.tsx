import type { ReactNode } from 'react'
import { Card } from '../../ui'
import { AlanLinks, ALAN_MO } from '../../ui/alan'

export const fieldClass = 'min-h-12 w-full rounded-xl border border-line bg-white px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

export function CareNote({ children }: { children: ReactNode }) {
  return (
    <Card className="space-y-2">
      <div role="status" className="space-y-2">{children}</div>
      <AlanLinks guide={ALAN_MO} label="Mo and the Alan Clinic" />
    </Card>
  )
}
