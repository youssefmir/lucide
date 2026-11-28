// The landing page: the hero, then how the check-up works. Its button opens the list of tests.

import { useNavigation } from '../../navigation'
import { Button, Label, NumberedItem, Screen } from '../../ui'

export default function WelcomeScreen() {
  const { next } = useNavigation()
  const start = <Button onClick={() => next('welcome')}>Start the check-up</Button>

  return (
    <>
      <Screen
        id="welcome"
        quiet="Your watch counts your steps."
        title="Lucide checks the rest."
        lede="Nearly half of dementia cases are linked to 14 risk factors you can change. The biggest one, hearing loss, is the one your watch can't measure. In 5 minutes, check your hearing and your vision, then see which doctor to book and what Alan covers."
        footer={start}
      />

      <section className="pt-16 pb-8 sm:pt-24">
        <div className="mb-12 flex items-center gap-4">
          <Label className="text-ink">How it works</Label>
          <span className="h-px flex-1 bg-line" />
        </div>
        <div className="grid gap-10 sm:px-6 lg:grid-cols-[1fr_1.3fr]">
          <div className="flex flex-col items-start gap-8">
            <h2 className="text-4xl leading-[1.08] font-medium tracking-[-0.04em] text-balance sm:text-[54px]">
              <span className="block text-quiet">Three steps.</span>
              <span className="block">One plan you can book.</span>
            </h2>
            {start}
          </div>
          <ol>
            <NumberedItem n={1} title="Check what your watch can't">
              Test your hearing and your vision in the browser. Your steps come straight from your watch.
            </NumberedItem>
            <NumberedItem n={2} title="See your 14 levers">
              Each lever shows its share of dementia cases, from the Lancet Commission on dementia, 2024.
            </NumberedItem>
            <NumberedItem n={3} title="Book the right care">
              Lucide names the doctor to see and what Alan covers, like class I hearing aids and class A glasses at €0.
            </NumberedItem>
          </ol>
        </div>
      </section>
    </>
  )
}
