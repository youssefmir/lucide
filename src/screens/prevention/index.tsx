import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { useAuth } from '../../state/AuthContext'
import { GUEST_USER } from '../../state/auth'
import { Button, Screen } from '../../ui'
import { useMember } from '../watch/api'
import { DataSources } from '../profile/DataSources'
import { DiabetesCheck } from './DiabetesCheck'
import { HeartCheck } from './HeartCheck'
import { SleepCheck } from './SleepCheck'
import { SleepDiary } from './SleepDiary'
import { BreathingCheck } from './BreathingCheck'

import { preventionCheck } from './checks'

function PreventionChecks({ memberId }: { memberId: string }) {
  const { goTo, fragment } = useNavigation()
  const { user } = useAuth()
  const check = preventionCheck(fragment)
  const { member } = useMember(memberId, !!user?.demo && check.id === 'sleep')

  return (
    <Screen
      id="prevention"
      title={check.title}
      lede={check.description}
      footer={<Button variant="secondary" onClick={() => goTo('result')}>My summary</Button>}
    >
      {check.id === 'heart' && <HeartCheck />}
      {check.id === 'diabetes' && <DiabetesCheck />}
      {check.id === 'sleep' && (
        <div className="space-y-12">
          <SleepCheck member={member?.id === memberId ? member : null} />
          {user?.memberId === GUEST_USER.memberId && <DataSources sleepOnly returnTo="sleep" />}
          <SleepDiary memberId={memberId} />
        </div>
      )}
      {check.id === 'breathing' && <BreathingCheck />}
    </Screen>
  )
}

export default function PreventionScreen() {
  const { memberId } = useCheckup()
  return <PreventionChecks key={memberId} memberId={memberId} />
}
