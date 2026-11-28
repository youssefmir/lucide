import type { FormEvent } from 'react'
import { useLocalList } from '../../state/useLocalList'
import { Button } from '../../ui'
import { AddToSummary } from '../../ui/AddToSummary'
import { downloadText } from '../../ui/download'
import { fieldClass } from './shared'

interface Night {
  day: string
  bedtime: string
  wake: string
  minutes: number
  awake: number
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const SOURCE = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3250369/'

function validNight(value: unknown): value is Night {
  if (!value || typeof value !== 'object') return false
  const n = value as Partial<Night>
  return typeof n.day === 'string' && DAY.test(n.day)
    && typeof n.bedtime === 'string' && TIME.test(n.bedtime)
    && typeof n.wake === 'string' && TIME.test(n.wake)
    && typeof n.minutes === 'number' && Number.isInteger(n.minutes) && n.minutes >= 0 && n.minutes <= 1440
    && typeof n.awake === 'number' && Number.isInteger(n.awake) && n.awake >= 0 && n.awake <= 1440
}

function today() {
  const day = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`
}

export function SleepDiary({ memberId }: { memberId: string }) {
  const [nights, setNights] = useLocalList('lucide.sleep-diary.v1:' + memberId, validNight)

  const observations = nights.map((n) =>
    `${n.day} · tried to sleep ${n.bedtime} · woke ${n.wake} · ${n.minutes} min to fall asleep · ${n.awake} min awake`,
  )

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const entry = {
      day: String(form.get('day')),
      bedtime: String(form.get('bedtime')),
      wake: String(form.get('wake')),
      minutes: Number(form.get('minutes')),
      awake: Number(form.get('awake')),
    }
    if (!validNight(entry) || entry.day > today()) return
    setNights((prev) => [...prev.filter((n) => n.day !== entry.day), entry].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 7))
    event.currentTarget.reset()
  }

  return (
    <section className="max-w-3xl space-y-4 border-t border-line pt-8">
      <h2 className="text-2xl font-medium tracking-[-0.03em]">Keep a sleep diary</h2>
      <p>If falling asleep or staying asleep is difficult, record up to seven mornings for your next appointment.</p>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1">Morning date
            <input className={fieldClass} name="day" type="date" defaultValue={today()} max={today()} required />
          </label>
          <label className="grid gap-1">Tried to sleep at
            <input className={fieldClass} name="bedtime" type="time" required />
          </label>
          <label className="grid gap-1">Woke up at
            <input className={fieldClass} name="wake" type="time" required />
          </label>
          <label className="grid gap-1">Minutes to fall asleep
            <input className={fieldClass} name="minutes" type="number" min="0" max="1440" required />
          </label>
          <label className="grid gap-1">Minutes awake overnight
            <input className={fieldClass} name="awake" type="number" min="0" max="1440" required />
          </label>
        </div>
        <Button type="submit">Save this night</Button>
      </form>
      {nights.length > 0 && (
        <>
          <ul aria-live="polite" className="divide-y divide-line">
            {nights.map((n) => (
              <li key={n.day} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <p>{n.day} · {n.bedtime} to {n.wake} · {n.minutes} min to fall asleep · {n.awake} min awake</p>
                <Button variant="link" aria-label={`Remove night ${n.day}`} onClick={() => setNights((prev) => prev.filter((item) => item.day !== n.day))}>Remove</Button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <AddToSummary topic="sleep" note={{
              action: 'Bring your sleep diary to your next appointment if sleep is still difficult.', details: observations,
            }} />
            <Button variant="link" onClick={() => downloadText('lucide-sleep-diary.txt', [
              'Lucide sleep diary', '', ...observations, '', SOURCE,
            ])}>Download sleep diary</Button>
          </div>
        </>
      )}
      <p className="text-sm text-muted">Entries stay in this browser. Add the same date again to correct it.</p>
      <a className="inline-block text-sm underline underline-offset-4" href={SOURCE}>About sleep diaries</a>
    </section>
  )
}
