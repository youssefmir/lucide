// The landing page: the hero, then how the check-up works. Its button opens the list of tests.

import { useState } from 'react'
import { useNavigation } from '../../navigation'
import { Button, Card, Label, NumberedItem, Screen, reveal } from '../../ui'
import { SwapWords } from '../../ui/SwapWords'
import { MiniLeverCircle } from '../result'

/** What Lucide checks, in turn, in the hero title. The last one is what screen readers hear. */
const CHECKS = ['your hearing.', 'your vision.', 'the rest.'] as const

export default function WelcomeScreen() {
  const { next, goTo, openTests } = useNavigation()
  const [paused, setPaused] = useState(false)
  const concerns = [
    ['Memory and senses', 'Check hearing and vision.', openTests],
    ['Steadiness at home', 'Check a room and your mobility.', () => goTo('fall-prevention')],
    ['Sleep', 'Check symptoms and keep a diary.', () => goTo('prevention', 'sleep')],
    ['Breathing', 'Prepare a summary of ongoing symptoms.', () => goTo('prevention', 'breathing')],
    ['Heart and blood pressure', 'Review your home readings.', () => goTo('prevention')],
    ['Blood sugar', 'Check factors linked to type 2 diabetes.', () => goTo('prevention', 'diabetes')],
  ] as const
  const start = <Button onClick={() => next('welcome')}>Start the check-up</Button>

  return (
    <>
      <Screen
        id="welcome"
        quiet="Choose what to check."
        title={
          <>
            Lucide checks <SwapWords words={CHECKS} paused={paused} />
          </>
        }
        lede="Nearly half of dementia cases are linked to 14 risk factors you can change. Check your hearing and vision, or choose a health concern. Get a next step and see how Alan can help. You can start without a watch."
        footer={<>{start}
          <Button variant="secondary" onClick={() => goTo('prevention')}>Explore health checks</Button>
          <Button variant="link" className="motion-reduce:hidden" onClick={() => setPaused((value) => !value)}>
            {paused ? 'Resume headline' : 'Pause headline'}
          </Button>
        </>}
      />

      <section className="space-y-5 pt-12 sm:px-6" aria-labelledby="choose-concern">
        <h2 id="choose-concern" className="text-2xl font-medium">What would you like to check?</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {concerns.map(([title, description, open]) => (
            <Card key={title}>
              <Button variant="link" onClick={open}>{title}</Button>
              <p className="mt-2 text-sm text-muted">{description}</p>
            </Card>
          ))}
        </div>
      </section>
      <section className="pt-16 pb-8 sm:pt-24">
        <div {...reveal()} className="mb-12 flex items-center gap-4">
          <Label className="text-ink">How it works</Label>
          <span className="h-px flex-1 bg-line" />
        </div>
        <div className="grid gap-10 sm:px-6 lg:grid-cols-[1fr_1.3fr]">
          <div className="flex flex-col items-start gap-8">
            <h2 className="text-4xl leading-[1.08] font-medium tracking-[-0.04em] text-balance sm:text-[54px]">
              <span {...reveal(60)} className="block text-quiet">
                Three steps.
              </span>
              <span {...reveal(180)} className="block">
                One plan you can book.
              </span>
            </h2>
            <div {...reveal(300)} className="flex items-center gap-5">
              <MiniLeverCircle className="shrink-0" />
              <p className="max-w-56 text-[15px] leading-relaxed font-light text-muted">
                45 % of dementia cases worldwide are linked to these 14 levers.
              </p>
            </div>
            <div {...reveal(420)}>{start}</div>
          </div>
          <ol>
            <NumberedItem n={1} title="Check what your watch can't">
              Test your hearing and your vision in the browser. Add watch history if you have it.
            </NumberedItem>
            <NumberedItem n={2} title="See your 14 levers">
              Each lever shows its share of dementia cases, from the Lancet Commission on dementia, 2024.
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
