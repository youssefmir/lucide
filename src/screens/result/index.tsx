// Your result: the next steps first (the first action, the checks the member added, the plan
// written by Claude on the coded care pathways), then memory as one result among others: the
// 14-lever circle coloured by the check-up, with the lever list and its details (issues 09 and 10).
//
// Also exported for the Welcome screen: MiniLeverCircle, the same circle, small and grey.

import { useMemo, useRef, useState } from 'react'
import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { useAuth } from '../../state/AuthContext'
import { LEVERS } from '../../levers'
import { PREVENTION_TOPICS, type PreventionNotes, type PreventionTopic, type SavedPreventionNote } from '../../state/preventionNotes'
import { Button, Card, Screen } from '../../ui'
import { downloadText } from '../../ui/download'
import { AlanLinks, ALAN_MAP } from '../../ui/alan'
import { PATHWAYS } from '../../../server/pathways'
import type { SegmentId } from './circle'
import { CircleLegend, LEVERS_SHARE, LeverCircle } from './LeverCircle'
import { LeverPanel } from './LeverPanel'
import { Plan } from './Plan'
import { buildPathwayRequest } from './request'
import { usePathwayPlan } from './usePathwayPlan'

export { CircleLegend, LeverCircle, MiniLeverCircle } from './LeverCircle'

function savedNotesInOrder(notes?: PreventionNotes) {
  const contextOnly = (topic: PreventionTopic) => topic === 'wearableActivity' || topic === 'wearableSleep'
  return (Object.entries(notes ?? {}) as Array<[PreventionTopic, SavedPreventionNote]>)
    .sort(([topicA, a], [topicB, b]) =>
      Number(!!b.urgent) - Number(!!a.urgent)
      || Number(contextOnly(topicA)) - Number(contextOnly(topicB))
      || b.savedAt - a.savedAt,
    )
}

export default function ResultScreen() {
  const { screen, goTo } = useNavigation()
  const { memberId, statuses, results, preventionNotes, setPreventionNote, reset } = useCheckup()
  const { user } = useAuth()
  const request = useMemo(() => buildPathwayRequest({ memberId, statuses, results }), [memberId, statuses, results])
  const savedNotes = savedNotesInOrder(preventionNotes)
  const hasNotes = savedNotes.length > 0
  const alanVisionReview = results.answers.alan_vision_review === 'yes'
  const hasMemoryResults = alanVisionReview || Object.keys(request.results).length > 0
    || LEVERS.some((lever) => results.answers[lever.id] !== undefined)
  const [memoryOpen, setMemoryOpen] = useState(false)
  const showMemory = !hasNotes || hasMemoryResults || memoryOpen
  const { plan, loading } = usePathwayPlan(request, screen === 'result' && !!user?.demo && showMemory)
  const [selected, setSelected] = useState<SegmentId | null>(null)
  const circleRef = useRef<HTMLDivElement>(null)
  const planRef = useRef<HTMLDivElement>(null)

  const count = request.priorityActions.length
  const title = hasNotes || count > 0 ? 'Your next steps.' : 'Nothing to act on today.'

  /** From the list, on a phone, bring the circle back into view with the tapped arc. */
  function selectFromList(id: SegmentId | null) {
    setSelected(id)
    if (id && !window.matchMedia('(min-width: 64rem)').matches) {
      circleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const firstAction = savedNotes[0]?.[1].action ?? plan.actions[0]?.title
  const { hearingSrt, visionLogMar, dailySteps, pm25Mean, bmi, phq2 } = request.results

  function downloadSummary() {
    const readings = [
      hearingSrt !== undefined && `Lucide hearing test · ${hearingSrt.toFixed(1)} dB SNR`,
      visionLogMar !== undefined && `Lucide vision test · ${visionLogMar.toFixed(2)} logMAR`,
      user?.demo && dailySteps !== undefined && `Synthetic demo watch · ${Math.round(dailySteps)} steps per day`,
      pm25Mean !== undefined && `Air quality lookup · ${pm25Mean.toFixed(1)} µg/m³ PM2.5${results.pm25Place ? ` · ${results.pm25Place}` : ''}`,
      bmi !== undefined && `Body mass index from reported height and weight · ${bmi.toFixed(1)} kg/m²`,
      phq2 !== undefined && `Mood questionnaire (PHQ-2) · ${phq2}/6`,
      alanVisionReview && 'Reported by the member · Alan vision check suggested an eye appointment.',
    ].filter((reading) => typeof reading === 'string')

    downloadText('lucide-care-summary.txt', [
      'Lucide prevention summary', new Date().toLocaleDateString('en-GB'),
      ...(user?.demo ? ['Demo profile'] : []), '',
      ...(readings.length ? ['Recorded checks', ...readings, ''] : []),
      ...savedNotes.flatMap(([topic, note]) => [
        `${PREVENTION_TOPICS[topic]} · added ${new Date(note.savedAt).toLocaleDateString('en-GB')}`,
        note.action, ...note.details, '',
      ]),
      ...(showMemory ? plan.actions.flatMap((action) => [
        action.title, `Who to see: ${PATHWAYS[action.leverId].whoToSee}`, ...action.steps, '',
      ]) : []),
      ...(alanVisionReview ? ['Bring the result from your Alan check to an eye appointment.', ''] : []),
    ])
  }

  return (
    <Screen
      id="result"
      quiet="Your result."
      title={title}
      lede="What to do first, who to see and what Alan pays for. The checks you added come first, then your memory result."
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
      {(firstAction || alanVisionReview) && (
        <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-muted">First action to consider</p>
            <p className="text-xl font-medium">{firstAction ?? 'Book an eye appointment'}</p>
          </div>
          <Button variant="secondary" onClick={downloadSummary}>Download care summary</Button>
        </Card>
      )}
      {hasNotes && (
        <Card className="space-y-4">
          <h2 className="text-xl font-medium">Checks you added</h2>
          <ul className="divide-y divide-line">
            {savedNotes.map(([topic, note]) => (
              <li key={topic} className="flex flex-wrap items-start justify-between gap-x-5 gap-y-2 py-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-medium">{PREVENTION_TOPICS[topic]}</h3>
                  <p>{note.action}</p>
                  {note.details.map((detail, index) => <p key={index} className="text-sm text-muted">{detail}</p>)}
                </div>
                <Button variant="link" aria-label={`Remove ${PREVENTION_TOPICS[topic]} from the summary`} onClick={() => setPreventionNote(topic, null)}>Remove</Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {alanVisionReview && (
        <Card className="space-y-3">
          <p>You reported that your Alan vision check suggested an eye appointment. Bring that result with you.</p>
          <AlanLinks guide={ALAN_MAP} label="Find out about Alan Map" />
        </Card>
      )}
      {!showMemory ? (
        <Button variant="link" className="self-start" onClick={() => setMemoryOpen(true)}>Show the memory check and its 14 factors</Button>
      ) : (
        <>
          <div className="mt-10 flex flex-col gap-2 border-t border-line pt-10 sm:mt-14">
            <h2 className="text-2xl font-medium tracking-[-0.03em]">Your memory</h2>
            <p className="max-w-2xl text-[15px] leading-relaxed font-light text-muted">
              {LEVERS_SHARE} of dementia cases are linked to 14 factors you can change. Start with the plan. In the circle
              under it, each coloured arc is one factor: tap it to see what Lucide measured.
            </p>
          </div>
          <div className="mt-6">
            <Plan plan={plan} loading={loading} statuses={statuses} listRef={planRef} />
          </div>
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
        </>
      )}
    </Screen>
  )
}
