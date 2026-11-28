// The landing page: the hero, then how the check-up works. Its button opens the list of tests.

import { useState } from 'react'
import { useNavigation } from '../../navigation'
import { Button, Label, NumberedItem, Screen, reveal } from '../../ui'
import { SwapWords } from '../../ui/SwapWords'
import { MiniLeverCircle } from '../result'
import { HeroAvatar } from './HeroAvatar'

/** What Lucide checks, in turn, in the hero title. The last one is what screen readers hear. */
const CHECKS = ['your hearing.', 'your vision.', 'your home.', 'your heart.', 'what you can change.'] as const

export default function WelcomeScreen() {
  const { openTests } = useNavigation()
  const [paused, setPaused] = useState(false)

  return (
    <>
      <Screen
        id="welcome"
        quiet="Prevention, in a few minutes."
        title={
          <>
            Lucide checks <SwapWords words={CHECKS} paused={paused} />
          </>
        }
        lede="Short checks on what you can act on: hearing, vision, falls at home, heart and blood sugar. Each one ends with one step, the doctor to see and what Alan pays for."
        visual={<HeroAvatar />}
        footer={<>
          <Button onClick={openTests}>See what you can change</Button>
          <Button variant="link" className="motion-reduce:hidden" onClick={() => setPaused((value) => !value)}>
            {paused ? 'Resume headline' : 'Pause headline'}
          </Button>
        </>}
      />

      <section className="pt-16 pb-8 sm:pt-24">
        <div {...reveal()} className="mb-12 flex items-center gap-4">
          <Label className="text-ink">How it works</Label>
          <span className="h-px flex-1 bg-line" />
        </div>
        <div className="grid gap-10 sm:px-6 lg:grid-cols-[1fr_1.3fr]">
          <div className="flex flex-col items-start gap-8">
            <h2 className="text-4xl leading-[1.08] font-medium tracking-[-0.04em] text-balance sm:text-[54px]">
              <span {...reveal(60)} className="block text-quiet">
                A few minutes per check.
              </span>
              <span {...reveal(180)} className="block">
                One plan you can book.
              </span>
            </h2>
            <div {...reveal(300)} className="flex items-center gap-5">
              <MiniLeverCircle className="shrink-0" />
              <p className="max-w-60 text-[15px] leading-relaxed font-light text-muted">
                Your memory gets its own result: nearly half of dementia cases are linked to 14 risk factors you can
                change.
              </p>
            </div>
          </div>
          <ol>
            <NumberedItem n={1} title="Pick what you can change">
              Hearing, vision, falls at home, heart or blood sugar. Each check takes a few minutes, on your phone.
            </NumberedItem>
            <NumberedItem n={2} title="Get one next step">
              A quick measure shows where you stand, then one thing to do about it.
            </NumberedItem>
            <NumberedItem n={3} title="Book the right care">
              Lucide names the doctor to see and what Alan covers. Class I hearing aids and class A glasses are €0 under 100 % Santé (France's zero out-of-pocket scheme).
            </NumberedItem>
          </ol>
        </div>
      </section>
    </>
  )
}
