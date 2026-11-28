// The prevention avatar at the top of "What you can change": the 3D body with one zone per check,
// the member's level and monthly streak, today's quest from their Thryve data, and every check as
// a list (the same zones, for keyboards and small screens).
//
// The game rewards showing up (Alan's Play challenge): a check counts the same whatever its result,
// a missed month restarts the streak without a word of blame, and a short night gives a rest quest.

import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useNavigation } from '../../navigation'
import { useAuth } from '../../state/AuthContext'
import { useCheckup } from '../../state/CheckupContext'
import { firstName } from '../../members'
import { Button, Card, Chip, Label, cx } from '../../ui'
import { level, loadLog, nextCheckin, recordProgress, recordQuest, saveLog, streak, totalXp, XP_QUEST } from './progress'
import { dailyQuest, weeklySteps, type DayValue } from './quest'
import { StepsTrend } from './StepsTrend'
import { useQuestData } from './useQuestData'
import { ZONES, zoneStates, type ZoneId, type ZoneState } from './zones'

const AvatarBody = lazy(() => import('./AvatarBody').then((m) => ({ default: m.AvatarBody })))

const STATE_COLORS: Record<ZoneState, string> = { todo: '#b9b4aa', done: '#2f8f5b', act: '#e2702a' }
const STATE_WORDS: Record<ZoneState, string> = { todo: 'To do', done: 'Done', act: 'A step to take' }

const today = () => new Date().toISOString().slice(0, 10)

function formatDay(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export function AvatarHub() {
  const { goTo, openMemoryChecks } = useNavigation()
  const { memberId, statuses, results, preventionNotes } = useCheckup()
  const states = useMemo(() => zoneStates({ statuses, results, preventionNotes }), [statuses, results, preventionNotes])
  const { data, build } = useQuestData(memberId)
  const [log, setLog] = useState(() => loadLog(memberId))
  const [shortNight, setShortNight] = useState(false)

  // Record the checks done since the last visit, and this month's check-in.
  useEffect(() => {
    const before = loadLog(memberId)
    const after = recordProgress(before, states, today())
    if (after !== before) saveLog(memberId, after)
    setLog(after)
  }, [memberId, states])

  const days: DayValue[] = useMemo(() => {
    if (!data) return []
    if (!shortNight) return data.days
    // Demo: the same data, with a short night as the latest one.
    const last = data.days.at(-1)
    return last ? [...data.days.slice(0, -1), { ...last, sleepMinutes: 335 }] : data.days
  }, [data, shortNight])
  const quest = data ? dailyQuest(days, data.granularity) : null
  const weeks = useMemo(() => (data ? weeklySteps(data.days, data.granularity) : []), [data])
  const drift = quest?.kind === 'drift'
  const beforeWeeks = weeks.slice(0, -4)
  const before = drift && beforeWeeks.length ? beforeWeeks.reduce((sum, w) => sum + w.steps, 0) / beforeWeeks.length : undefined

  const xp = totalXp(log)
  const lvl = level(xp)
  const months = streak(log, today())
  const questDone = log.quests.includes(today())
  const { user } = useAuth()
  const message = useAvatarMessage(states, quest, months)
  const doneCount = Object.values(states).filter((s) => s !== 'todo').length

  function open(id: ZoneId) {
    const zone = ZONES.find((z) => z.id === id)!
    if (zone.target.kind === 'memory') openMemoryChecks()
    else goTo(zone.target.id, zone.target.fragment)
  }

  function finishQuest() {
    const next = recordQuest(log, today())
    saveLog(memberId, next)
    setLog(next)
  }

  return (
    <section className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
      <div className="lg:sticky lg:top-24">
        <Suspense fallback={<div className="h-[520px] sm:h-[620px]" />}>
          <AvatarBody build={build} states={states} onOpen={open} className="h-[520px] sm:h-[620px]" />
        </Suspense>
        <p className="mt-2 text-center text-xs font-light text-muted">
          Tap an organ to open its check. Drag to turn. Anatomy: BodyParts3D and HuBMAP (CC BY 4.0).
        </p>
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <Label>Your prevention level</Label>
          <div className="mt-2 flex items-baseline justify-between gap-4">
            <p className="text-4xl font-medium tracking-[-0.04em]">Level {lvl.level}</p>
            <p className="text-sm text-muted tabular-nums">{xp} XP</p>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
            <div className="h-full rounded-full bg-ink transition-[width] duration-700" style={{ width: `${Math.round(lvl.share * 100)}%` }} />
          </div>
          <p className="mt-3 text-[15px] font-light text-muted">
            {doneCount} of {ZONES.length} checks done.{' '}
            {months > 0
              ? `Check-in streak: ${months} ${months === 1 ? 'month' : 'months'}. Next check-in from ${formatDay(nextCheckin(today()))}.`
              : 'Do one check this month to start your streak.'}
          </p>
          <p className="mt-1 text-sm font-light text-muted">Every check counts the same, whatever the result.</p>
        </div>

        {message && (
          <div className="flex flex-col gap-2" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2">
              <Label className="text-ink">{user ? `For ${firstName(user.name)}, today` : 'Today'}</Label>
              {message.source === 'claude' && <Chip>Written by Claude</Chip>}
            </div>
            <p className="text-xl leading-snug font-medium tracking-[-0.02em] text-balance">{message.message}</p>
          </div>
        )}

        <Card className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label className="text-ink">Today's quest</Label>
            {questDone && <Chip>Done today · +{XP_QUEST} XP</Chip>}
          </div>
          {quest ? (
            <>
              <p className="text-2xl font-medium tracking-[-0.03em]">{quest.title}</p>
              <p className="text-[15px] leading-relaxed font-light text-muted">{quest.why}</p>
              <details key={quest.kind} open={drift || undefined} className="group text-sm font-light text-muted">
                <summary className="w-fit cursor-pointer list-none underline decoration-line underline-offset-4 hover:text-ink">
                  Why this quest?
                </summary>
                {weeks.length >= 2 && (
                  <div className="mt-3">
                    <StepsTrend points={weeks} shadeLast={drift ? 4 : 0} before={before} />
                  </div>
                )}
                <ul className="mt-2 flex flex-col gap-1">
                  {quest.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                  <li>
                    {data?.source}
                    {data?.asOf && `, latest data ${formatDay(data.asOf)}`}.
                  </li>
                </ul>
              </details>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
                {quest.kind !== 'none' && !questDone && (
                  <Button variant="secondary" onClick={finishQuest}>
                    I did it
                  </Button>
                )}
                <Button variant="link" onClick={() => setShortNight((on) => !on)}>
                  {shortNight ? 'Back to the real data' : 'Demo: after a short night'}
                </Button>
              </div>
            </>
          ) : (
            <p className="text-[15px] font-light text-muted">Loading your watch data…</p>
          )}
        </Card>

        <div>
          <Label>Your checks</Label>
          <ul className="mt-2">
            {ZONES.map((zone) => (
              <li key={zone.id}>
                <button
                  type="button"
                  onClick={() => open(zone.id)}
                  className="group flex w-full items-center gap-3 border-b border-line py-3 text-left"
                >
                  <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: STATE_COLORS[states[zone.id]] }} />
                  <span className="font-medium">{zone.label}</span>
                  <span className="hidden text-sm font-light text-muted sm:inline">{zone.action}</span>
                  <span className={cx('ml-auto text-sm', states[zone.id] === 'todo' ? 'text-muted' : 'text-ink')}>
                    {STATE_WORDS[states[zone.id]]}
                  </span>
                  <span aria-hidden className="text-muted transition-transform group-hover:translate-x-0.5">→</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/** The avatar's line of the day, written by Claude from the facts the code computed (or a template). */
function useAvatarMessage(states: Record<ZoneId, ZoneState>, quest: { kind: string; title: string } | null, streakMonths: number) {
  const [message, setMessage] = useState<{ message: string; source: 'claude' | 'template' } | null>(null)
  const body = quest ? JSON.stringify({ zones: states, quest: { kind: quest.kind, title: quest.title }, streakMonths }) : null
  useEffect(() => {
    if (!body) return
    const controller = new AbortController()
    fetch('/api/avatar-message', { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((answer) => answer && typeof answer.message === 'string' && setMessage(answer))
      .catch(() => {})
    return () => controller.abort()
  }, [body])
  return message
}
