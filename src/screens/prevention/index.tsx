import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { useAuth } from '../../state/AuthContext'
import { GUEST_USER } from '../../state/auth'
import { Button, Screen } from '../../ui'
import { useMember } from '../watch/api'
import { WearableCard } from '../watch/WearableCard'
import { DiabetesCheck } from './DiabetesCheck'
import { HeartCheck } from './HeartCheck'
import { SleepCheck } from './SleepCheck'
import { SleepDiary } from './SleepDiary'
import { BreathingCheck } from './BreathingCheck'

const PATHWAYS = { heart: 'Heart', diabetes: 'Type 2 diabetes', sleep: 'Sleep', breathing: 'Breathing' } as const
type Pathway = keyof typeof PATHWAYS

function pathwayOf(fragment: string): Pathway {
  return Object.hasOwn(PATHWAYS, fragment) ? fragment as Pathway : 'heart'
}

function PreventionChecks({ memberId }: { memberId: string }) {
  const { goTo, fragment } = useNavigation()
  const { user } = useAuth()
  const { member } = useMember(memberId, !!user?.demo)
  const selected = pathwayOf(fragment)

  return (
    <Screen
      id="prevention"
      title="More health checks."
      lede="Pick an area you want to check today."
      footer={<Button variant="secondary" onClick={() => goTo('result')}>My summary</Button>}
    >
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a health check">
        {(Object.keys(PATHWAYS) as Pathway[]).map((pathway) => (
          <Button
            key={pathway}
            variant="secondary"
            aria-pressed={selected === pathway}
            className={selected === pathway ? 'border-ink' : undefined}
            onClick={() => goTo('prevention', pathway === 'heart' ? undefined : pathway)}
          >
            {PATHWAYS[pathway]}
          </Button>
        ))}
        <Button variant="secondary" onClick={() => goTo('fall-prevention')}>Fall prevention</Button>
      </div>
      <div hidden={selected !== 'heart'}><HeartCheck /></div>
      <div hidden={selected !== 'diabetes'}><DiabetesCheck /></div>
      <div hidden={selected !== 'sleep'} className="space-y-4">
        <SleepCheck member={member?.id === memberId ? member : null} />
        {selected === 'sleep' && user?.memberId === GUEST_USER.memberId && <WearableCard sleepOnly />}
        <SleepDiary memberId={memberId} />
      </div>
      <div hidden={selected !== 'breathing'}><BreathingCheck /></div>
    </Screen>
  )
}

export default function PreventionScreen() {
  const { memberId } = useCheckup()
  return <PreventionChecks key={memberId} memberId={memberId} />
}
