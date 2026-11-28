// The landing page: the hero, then how the check-up works. Its button opens the list of tests.

import { useState } from 'react'
import { useNavigation } from '../../navigation'
import { Button, Label, NumberedItem, Screen, reveal } from '../../ui'
import { SwapWords } from '../../ui/SwapWords'
import { MiniLeverCircle } from '../result'

/** What Lucide checks, in turn, in the hero title. The last one is what screen readers hear. */
const CHECKS = ['your hearing.', 'your vision.', 'your heart.', 'your sleep.', 'what your watch misses.'] as const

export default function WelcomeScreen() {
  const { openTests } = useNavigation()
  const [paused, setPaused] = useState(false)

  return (
    <>
      <Screen
        id="welcome"
        quiet="A check-up in a few minutes."
        title={
          <>
            Lucide checks <SwapWords words={CHECKS} paused={paused} />
          </>
        }
        lede="Test your hearing and vision in the browser, then check your heart, sleep, breathing and balance. Every result ends with the doctor to see and what Alan pays for. No watch needed."
        footer={<>
          <Button onClick={openTests}>Explore health checks</Button>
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
            <NumberedItem n={1} title="Check what your watch can't">
              Test your hearing and your vision in the browser, and see yourself next to people your age. Add watch
              history if you have it.
            </NumberedItem>
            <NumberedItem n={2} title="Pick what worries you">
              Heart, type 2 diabetes, sleep, breathing, or falls at home. Each check gives one clear next step.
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
