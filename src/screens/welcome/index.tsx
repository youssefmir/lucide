// Placeholder from issue 01. Issue 09 adds the grey 14-lever circle here.

import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'

export default function WelcomeScreen() {
  const { next } = useNavigation()
  return (
    <Screen
      id="welcome"
      quiet="Your watch counts your steps."
      title="Lucide checks the rest."
      lede="Nearly half of dementia cases are linked to 14 risk factors you can change. The biggest one, hearing loss, is the one your watch can't measure. In 5 minutes, check your hearing and your vision, then see which doctor to book and what Alan covers."
      footer={<Button onClick={() => next('welcome')}>Start the check-up</Button>}
    />
  )
}
