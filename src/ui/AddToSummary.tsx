import { useNavigation } from '../navigation'
import { useCheckup } from '../state/CheckupContext'
import type { PreventionNote, PreventionTopic } from '../state/preventionNotes'
import { Button } from '.'

export function AddToSummary({ topic, note }: { topic: PreventionTopic; note: PreventionNote }) {
  const { goTo } = useNavigation()
  const { preventionNotes, setPreventionNote } = useCheckup()
  const saved = preventionNotes?.[topic]
  const same = saved && saved.action === note.action && saved.urgent === note.urgent
    && JSON.stringify(saved.details) === JSON.stringify(note.details)

  return (
    <>
      {same ? (
        <Button variant="link" onClick={() => goTo('result')}>Open my summary</Button>
      ) : (
        <Button variant="secondary" onClick={() => setPreventionNote(topic, note)}>
          {saved ? 'Update my summary' : 'Add to my summary'}
        </Button>
      )}
    </>
  )
}
