// The landing page's visual: the same 3D avatar as the prevention page, lit by the member's own
// check-up. An organ opens its check, as on the prevention page.

import { lazy, Suspense, useMemo } from 'react'
import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { useMemberAgeSex } from '../../state/memberAgeSex'
import { zoneById, zoneStates, type ZoneId } from '../avatar/zones'

const AvatarBody = lazy(() => import('../avatar/AvatarBody').then((m) => ({ default: m.AvatarBody })))

export function HeroAvatar() {
  const { statuses, results, preventionNotes } = useCheckup()
  const { goTo, openMemoryChecks } = useNavigation()
  const { sex } = useMemberAgeSex()
  const states = useMemo(() => zoneStates({ statuses, results, preventionNotes }), [statuses, results, preventionNotes])

  function open(id: ZoneId) {
    const zone = zoneById(id)
    if (zone.target.kind === 'memory') openMemoryChecks()
    else goTo(zone.target.id, zone.target.fragment)
  }

  return (
    <div
      className="hero-avatar h-full"
      style={{
        background:
          'radial-gradient(55% 45% at 50% 40%, rgba(255,214,170,0.55), rgba(255,214,170,0) 70%), radial-gradient(45% 35% at 30% 80%, rgba(123,91,230,0.10), rgba(123,91,230,0) 70%), radial-gradient(45% 35% at 75% 72%, rgba(31,163,143,0.10), rgba(31,163,143,0) 70%)',
      }}
    >
      <Suspense fallback={<div className="h-[460px] md:h-full" />}>
        <AvatarBody build={sex} states={states} onOpen={open} className="h-[460px] md:h-full" />
      </Suspense>
    </div>
  )
}
