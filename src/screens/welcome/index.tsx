// Placeholder from issue 01. Issue 09 adds the grey 14-lever circle here.

import { useState } from 'react'
import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'

export default function WelcomeScreen() {
  const { next, goTo } = useNavigation()
  const [paused, setPaused] = useState(false)
  return (
    <Screen
      id="welcome"
      quiet={
        <>
          <span className="sr-only">Your watch counts your steps.</span>
          <span className="welcome-lines" aria-hidden="true" data-paused={paused}>
            <span>Your watch counts your steps.</span>
            <span>Your hearing matters, too.</span>
            <span>Your vision can change.</span>
          </span>
        </>
      }
      title="Lucide checks the rest."
      lede="Nearly half of dementia cases are linked to 14 risk factors you can change. The biggest one, hearing loss, is the one your watch can't measure. In 5 minutes, check your hearing and your vision, then see which doctor to book and what Alan covers."
      footer={
        <>
          <Button onClick={() => next('welcome')}>Start the check-up</Button>
          <Button variant="secondary" onClick={() => goTo('fall-prevention')}>Prevent falls at home</Button>
          <Button variant="link" className="motion-reduce:hidden" onClick={() => setPaused((value) => !value)}>
            {paused ? 'Resume headline' : 'Pause headline'}
          </Button>
        </>
      }
    />
  )
}
