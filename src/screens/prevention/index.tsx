import { useState } from 'react'
import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Screen } from '../../ui'
import { useMember } from '../watch/api'
import { DiabetesCheck } from './DiabetesCheck'
import { HeartCheck } from './HeartCheck'
import { SleepCheck } from './SleepCheck'

const PATHWAYS = ['Heart', 'Type 2 diabetes', 'Sleep'] as const
type Pathway = (typeof PATHWAYS)[number]

function PreventionChecks({ memberId }: { memberId: string }) {
  const { goTo } = useNavigation()
  const { member } = useMember(memberId)
  const [selected, setSelected] = useState<Pathway>('Heart')

  return (
    <Screen
      id="prevention"
      title="More health checks."
      lede="Pick an area you want to check today."
    >
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a health check">
        {PATHWAYS.map((pathway) => (
          <Button
            key={pathway}
            variant="secondary"
            aria-pressed={selected === pathway}
            className={selected === pathway ? 'border-ink' : undefined}
            onClick={() => setSelected(pathway)}
          >
            {pathway}
          </Button>
        ))}
        <Button variant="secondary" onClick={() => goTo('fall-prevention')}>Fall prevention</Button>
      </div>
      <div hidden={selected !== 'Heart'}><HeartCheck /></div>
      <div hidden={selected !== 'Type 2 diabetes'}><DiabetesCheck /></div>
      <div hidden={selected !== 'Sleep'}><SleepCheck member={member?.id === memberId ? member : null} /></div>
    </Screen>
  )
}

export default function PreventionScreen() {
  const { memberId } = useCheckup()
  return <PreventionChecks key={memberId} memberId={memberId} />
}
