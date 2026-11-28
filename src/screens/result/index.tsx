// Your result (issues 09 and 10): the 14-lever circle coloured by the check-up, the lever list
// and its details, then the priority actions written by Claude on the coded care pathways.
//
// Also exported for the Welcome screen: MiniLeverCircle, the same circle, small and grey.

import { useMemo, useRef, useState } from 'react'
import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Card, Screen } from '../../ui'
import type { SegmentId } from './circle'
import { CircleLegend, LEVERS_SHARE, LeverCircle } from './LeverCircle'
import { LeverPanel } from './LeverPanel'
import { Plan } from './Plan'
import { buildPathwayRequest } from './request'
import { usePathwayPlan } from './usePathwayPlan'

export { CircleLegend, LeverCircle, MiniLeverCircle } from './LeverCircle'

const COUNT_WORDS = ['', 'this one', 'these 2', 'these 3'] as const

export default function ResultScreen() {
  const { screen, goTo } = useNavigation()
  const { memberId, statuses, results, reset } = useCheckup()
  const request = useMemo(() => buildPathwayRequest({ memberId, statuses, results }), [memberId, statuses, results])
  const { plan, loading } = usePathwayPlan(request, screen === 'result')
  const [selected, setSelected] = useState<SegmentId | null>(null)
  const circleRef = useRef<HTMLDivElement>(null)
  const planRef = useRef<HTMLDivElement>(null)

  const count = request.priorityActions.length
  const title = count === 0 ? 'All 14 levers are green.' : `Start with ${COUNT_WORDS[count]}.`

  /** From the list, on a phone, bring the circle back into view with the tapped arc. */
  function selectFromList(id: SegmentId | null) {
    setSelected(id)
    if (id && !window.matchMedia('(min-width: 64rem)').matches) {
      circleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <Screen
      id="result"
      quiet={`${LEVERS_SHARE} of dementia cases are linked to 14 factors you can change.`}
      title={title}
      lede="The whole circle is every case of dementia, and each coloured arc is one factor. Tap an arc to see what Lucide measured."
      footer={
        <Button
          variant="secondary"
          onClick={() => {
            reset()
            setSelected(null)
            goTo('welcome')
          }}
        >
          Start again
        </Button>
      }
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-16">
        <div ref={circleRef} className="flex scroll-mt-24 flex-col items-center gap-6">
          <LeverCircle
            statuses={statuses}
            selected={selected}
            onSelect={setSelected}
            priorities={request.priorityActions}
          />
          <CircleLegend statuses={statuses} />
        </div>
        <Card className="lg:mt-2">
          <LeverPanel
            selected={selected}
            onSelect={selectFromList}
            statuses={statuses}
            results={request.results}
            priorities={request.priorityActions}
            onShowPlan={() => planRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          />
        </Card>
      </div>
      <div className="mt-10 sm:mt-14">
        <Plan plan={plan} loading={loading} statuses={statuses} listRef={planRef} />
      </div>
    </Screen>
  )
}
