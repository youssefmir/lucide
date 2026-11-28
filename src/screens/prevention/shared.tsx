import type { ReactNode } from 'react'
import { Card } from '../../ui'

export const GP_GUIDE = 'https://alan.com/fr-fr/blog/etre-partenaire-sante/a/app-mobile-vos-medecins-toujours-a-portee-de-main'

export const fieldClass = 'min-h-12 w-full rounded-xl border border-line bg-white px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

export function CareNote({ children }: { children: ReactNode }) {
  return (
    <Card className="space-y-2">
      <div role="status" className="space-y-2">{children}</div>
      <a className="inline-block underline underline-offset-4" href={GP_GUIDE}>How to find a GP in Alan</a>
    </Card>
  )
}
