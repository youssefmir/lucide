import type { WearableSummary } from '../../../server/thryve'
import { AddToSummary } from '../../ui/AddToSummary'

export function WearableReadings({ data, sleepOnly = false }: { data: WearableSummary; sleepOnly?: boolean }) {
  const { steps, sleepMinutes: sleep } = data
  const details = [
    !sleepOnly && steps && `${Math.round(steps.mean).toLocaleString('en')} steps per day · ${steps.source} · ${steps.days} recorded days, ${steps.firstDay} to ${steps.lastDay}`,
    sleep && `${(sleep.mean / 60).toFixed(1)} hours asleep per night · ${sleep.source} · ${sleep.days} recorded nights, ${sleep.firstDay} to ${sleep.lastDay}`,
  ].filter((item): item is string => typeof item === 'string')

  if (!details.length) return <p role="status">No relevant readings were found in the last 28 complete days.</p>
  return (
    <div className="space-y-2">
      <div className="space-y-2" aria-live="polite">
        {details.map((line) => <p key={line}>{line}</p>)}
      </div>
      <AddToSummary
        topic={sleepOnly ? 'wearableSleep' : 'wearableActivity'}
        note={{
          action: 'Bring these readings as context when you discuss your sleep or activity.',
          details: [...details, 'Only recorded days contribute to the averages.'],
        }}
      />
    </div>
  )
}
