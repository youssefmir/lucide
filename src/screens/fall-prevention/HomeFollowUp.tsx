import { useLocalList } from '../../state/useLocalList'
import { Button, Card } from '../../ui'
import { HAZARD_GUIDANCE } from './hazards'

type Hazard = keyof typeof HAZARD_GUIDANCE
interface HomeAction { room: string; hazard: Hazard; done: boolean }

function validAction(value: unknown): value is HomeAction {
  if (!value || typeof value !== 'object') return false
  const row = value as Partial<HomeAction>
  return typeof row.room === 'string' && typeof row.hazard === 'string'
    && Object.hasOwn(HAZARD_GUIDANCE, row.hazard) && typeof row.done === 'boolean'
}

export function HomeFollowUp({ memberId, room, selected }: {
  memberId: string
  room: string
  selected: ReadonlySet<Hazard>
}) {
  const [actions, setActions] = useLocalList('lucide.home-actions.v1:' + memberId, validAction)
  const next = actions.find((item) => !item.done)
  const missing = [...selected].filter((hazard) => !actions.some((item) => item.room === room && item.hazard === hazard))

  return (
    <Card className="space-y-3">
      <h3 className="text-xl font-medium">Changes to make at home</h3>
      {next ? <p><strong>Next action</strong> · {HAZARD_GUIDANCE[next.hazard].action}</p> :
        <p>Save changes from your checklist and tick them off when they are done.</p>}
      {missing.length > 0 && (
        <Button variant="secondary" onClick={() => setActions((prev) => [
          ...prev,
          ...missing.filter((hazard) => !prev.some((item) => item.room === room && item.hazard === hazard))
            .map((hazard) => ({ room, hazard, done: false })),
        ])}>Save actions</Button>
      )}
      {actions.length > 0 && <ul className="divide-y divide-line">
        {actions.map((item) => (
          <li key={item.room + item.hazard} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <label className="flex min-h-10 cursor-pointer items-center gap-3">
              <input type="checkbox" className="size-5 accent-ink" checked={item.done} onChange={(e) => {
                const done = e.currentTarget.checked
                setActions((prev) => prev.map((row) => row.room === item.room && row.hazard === item.hazard ? { ...row, done } : row))
              }} />
              {item.room} · {HAZARD_GUIDANCE[item.hazard].label}
            </label>
            <Button variant="link" aria-label={`Remove action for ${HAZARD_GUIDANCE[item.hazard].label} in ${item.room}`} onClick={() =>
              setActions((prev) => prev.filter((row) => row.room !== item.room || row.hazard !== item.hazard))
            }>Remove</Button>
          </li>
        ))}
      </ul>}
      <p className="text-sm text-muted">Saved actions stay on this browser. A tick marks a change you made.</p>
    </Card>
  )
}
