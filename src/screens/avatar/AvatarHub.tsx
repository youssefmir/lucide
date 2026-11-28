// The prevention avatar at the top of "What you can change": the 3D body with one organ per check,
// and the game around it. Classic mechanics, bent to Alan's Play rules (reward showing up, never the
// number; never push someone run down; never shame):
//   - XP and titled levels, with how much is left to the next one, and a welcome bonus;
//   - a daily quest streak (a rest day keeps it) and a monthly check-in streak;
//   - a collection: light up the 8 organs; achievements to unlock; an aura when the body is whole;
//   - immediate rewards: confetti and a toast when an organ lights up, a level or an achievement comes;
//   - today's quest from the member's Thryve data, and one line a day written by Claude.

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigation } from '../../navigation'
import { useAuth } from '../../state/AuthContext'
import { useCheckup } from '../../state/CheckupContext'
import { firstName } from '../../members'
import { Button, Label, cx } from '../../ui'
import { CelebrationToast, type Celebration } from './Celebrate'
import { CalendarIcon, CheckIcon, Flame, ZoneIcon } from './icons'
import { NextReward, PointsRow } from './Rewards'
import {
  achievements,
  level,
  nextReward,
  points,
  loadLog,
  nextCheckin,
  questStreak,
  recordProgress,
  recordQuest,
  recordStamps,
  saveLog,
  streak,
  totalXp,
  XP_FIRST_CHECK,
  XP_QUEST,
  type GameLog,
} from './progress'
import { dailyQuest, weeklySteps, type DayValue, type QuestKind } from './quest'
import { StepsTrend } from './StepsTrend'
import { describeRupture, findRuptures, type Rupture } from './ruptures'
import { useQuestData } from './useQuestData'
import { ZONES, zoneById, zoneStates, type ZoneId, type ZoneState } from './zones'

const AvatarBody = lazy(() => import('./AvatarBody').then((m) => ({ default: m.AvatarBody })))

const today = () => new Date().toISOString().slice(0, 10)
const RING = ['#7b5be6', '#2f9fd6', '#1fa38f', '#e0a400', '#f07c2b', '#e04e63']

const QUEST_STYLE: Record<QuestKind, { tint: string; ink: string; label: string }> = {
  rest: { tint: 'linear-gradient(135deg, #eef0fd, #f6f2ff)', ink: '#4a68d9', label: 'Rest day' },
  drift: { tint: 'linear-gradient(135deg, #fff3df, #fff8ee)', ink: '#c77a00', label: 'Get back on track' },
  walk: { tint: 'linear-gradient(135deg, #e8f6ec, #f3fbf5)', ink: '#2e8b46', label: 'Walk' },
  keep: { tint: 'linear-gradient(135deg, #e6f4fb, #f2f9fd)', ink: '#1f86b8', label: 'A little more' },
  none: { tint: 'linear-gradient(135deg, #f4f3f1, #faf9f7)', ink: '#6f6c64', label: 'Quest' },
}

function formatDay(day: string, withYear = false) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    ...(withYear && { year: 'numeric' }),
    timeZone: 'UTC',
  })
}

/** The XP ring around the level number, in the zones' colours. */
function XpRing({ share, level: n, title }: { share: number; level: number; title: string }) {
  const r = 42
  const c = 2 * Math.PI * r
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id="lucide-xp" x1="0" y1="0" x2="1" y2="1">
            {RING.map((color, i) => (
              <stop key={color} offset={i / (RING.length - 1)} stopColor={color} />
            ))}
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} fill="none" stroke="#e7e4de" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="url(#lucide-xp)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0.03, share))}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center leading-none">
        <span className="text-[11px] font-medium tracking-wide text-muted uppercase">Level</span>
        <span className="mt-1 text-4xl font-semibold tracking-[-0.04em]">{n}</span>
        <span className="mt-1 text-[11px] font-medium" style={{ color: '#7b5be6' }}>
          {title}
        </span>
      </div>
    </div>
  )
}

function StreakTile({ icon, value, unit, note }: { icon: React.ReactNode; value: number; unit: string; note: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-3.5 py-3">
      <span className="shrink-0">{icon}</span>
      <div className="leading-tight">
        <p className="text-lg font-semibold tracking-[-0.02em]">
          {value} <span className="text-sm font-normal text-muted">{unit}</span>
        </p>
        <p className="text-xs text-muted">{note}</p>
      </div>
    </div>
  )
}

export function AvatarHub() {
  const showDemoSwitch = typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo')
  const { goTo, openMemoryChecks } = useNavigation()
  const { memberId, statuses, results, preventionNotes } = useCheckup()
  const { user } = useAuth()
  const states = useMemo(() => zoneStates({ statuses, results, preventionNotes }), [statuses, results, preventionNotes])
  const { data, build } = useQuestData(memberId)
  const [log, setLog] = useState<GameLog>(() => loadLog(memberId))
  const [shortNight, setShortNight] = useState(false)
  const [celebration, setCelebration] = useState<Celebration | null>(null)
  const celebrations = useRef(0)
  const clearCelebration = useCallback(() => setCelebration(null), [])

  const celebrate = useCallback((title: string, detail: string) => {
    celebrations.current += 1
    setCelebration({ id: celebrations.current, title, detail })
  }, [])

  // Record the checks done since the last visit, and celebrate the organs that just lit up.
  useEffect(() => {
    const before = loadLog(memberId)
    const progressed = recordProgress(before, states, today())
    const after = recordStamps(progressed, achievements(progressed, states, today()), today())
    if (after !== before) {
      saveLog(memberId, after)
      const fresh = (Object.keys(after.firstDone) as ZoneId[]).filter((zone) => !before.firstDone[zone])
      if (fresh.length && before.joined) {
        const names = fresh.map((zone) => zoneById(zone).label)
        const gainedLevel = level(totalXp(after)).level > level(totalXp(before)).level
        const earned = achievements(after, states, today()).filter((a) => a.unlocked && !achievements(before, beforeStates(before, states), today()).find((b) => b.id === a.id)?.unlocked)
        celebrate(
          earned.length ? `Achievement: ${earned[0].title}` : `${names.join(' and ')} lit up`,
          `+${fresh.length * XP_FIRST_CHECK} XP${earned.length ? ` · +${earned[0].points} points` : ''}${gainedLevel ? ` · Level ${level(totalXp(after)).level}` : ''}`,
        )
      }
    }
    setLog(after)
  }, [memberId, states, celebrate])

  const days: DayValue[] = useMemo(() => {
    if (!data) return []
    if (!shortNight) return data.days
    // Demo: the same data, with a short night as the latest one.
    const last = data.days.at(-1)
    return last ? [...data.days.slice(0, -1), { ...last, sleepMinutes: 335 }] : data.days
  }, [data, shortNight])
  const ruptures = useMemo(() => (data ? findRuptures(data.days, data.granularity) : []), [data])
  const stepsRupture = ruptures.find((r) => r.metric === 'steps')
  const quest = data ? dailyQuest(days, data.granularity, stepsRupture) : null
  const weeks = useMemo(() => (data ? weeklySteps(data.days, data.granularity) : []), [data])
  const drift = quest?.kind === 'drift'
  const beforeWeeks = weeks.slice(0, -4)
  const before = stepsRupture
    ? stepsRupture.before
    : drift && beforeWeeks.length
      ? beforeWeeks.reduce((sum, w) => sum + w.steps, 0) / beforeWeeks.length
      : undefined

  const xp = totalXp(log)
  const lvl = level(xp)
  const months = streak(log, today())
  const dayStreak = questStreak(log, today())
  const questDone = log.quests.includes(today())
  const message = useAvatarMessage(states, quest, months)
  const lit = ZONES.filter((zone) => states[zone.id] !== 'todo')
  const badges = achievements(log, states, today())
  const earnedPoints = points(badges)
  const next = nextReward(badges)
  const style = QUEST_STYLE[quest?.kind ?? 'none']
  const nextZone = ZONES.find((zone) => states[zone.id] === 'todo')

  function open(id: ZoneId) {
    const zone = zoneById(id)
    if (zone.target.kind === 'memory') openMemoryChecks()
    else goTo(zone.target.id, zone.target.fragment)
  }

  function finishQuest() {
    if (!quest) return
    const quested = recordQuest(log, today(), quest.kind)
    const next = recordStamps(quested, achievements(quested, states, today()), today())
    const unlocked = achievements(next, states, today()).filter((a, i) => a.unlocked && !badges[i].unlocked)
    const gainedLevel = level(totalXp(next)).level > lvl.level
    saveLog(memberId, next)
    setLog(next)
    const streakNow = questStreak(next, today())
    celebrate(
      unlocked.length ? `Achievement: ${unlocked[0].title}` : quest.kind === 'rest' ? 'Rest day done' : 'Quest done',
      `+${XP_QUEST} XP${unlocked.length ? ` · +${unlocked[0].points} points` : ''} · ${streakNow}-day streak${gainedLevel ? ` · Level ${level(totalXp(next)).level}` : ''}`,
    )
  }

  return (
    <section className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
      <div className="lg:sticky lg:top-24">
        <div
          className="relative overflow-hidden rounded-[28px]"
          style={{
            background:
              'radial-gradient(60% 45% at 50% 42%, rgba(255,214,170,0.55), rgba(255,214,170,0) 70%), radial-gradient(50% 40% at 30% 80%, rgba(123,91,230,0.10), rgba(123,91,230,0) 70%), radial-gradient(50% 40% at 75% 75%, rgba(31,163,143,0.10), rgba(31,163,143,0) 70%)',
          }}
        >
          <div className="absolute top-4 left-1/2 z-10 -translate-x-1/2 rounded-full border border-line bg-white/90 px-3.5 py-1.5 text-sm backdrop-blur">
            <span className="font-semibold">{lit.length}</span>
            <span className="text-muted"> of {ZONES.length} organs lit</span>
          </div>
          <Suspense fallback={<div className="h-[540px] sm:h-[640px]" />}>
            <AvatarBody build={build} states={states} onOpen={open} className="h-[540px] sm:h-[640px]" />
          </Suspense>
        </div>
        <p className="mt-2 text-center text-xs font-light text-muted">
          Tap an organ to open its check. Drag to turn. Anatomy: BodyParts3D and HuBMAP (CC BY 4.0).
        </p>
      </div>

      <div className="flex flex-col gap-5">
        {/* Level and streaks */}
        <div className="rounded-[24px] border border-line bg-white p-5">
          <div className="flex items-center gap-5">
            <XpRing share={lvl.share} level={lvl.level} title={lvl.title} />
            <div className="min-w-0 flex-1">
              <p className="text-xl font-semibold tracking-[-0.02em]">
                {lvl.toNext} XP to level {lvl.level + 1}
              </p>
              <p className="mt-1 text-sm text-muted">
                {xp} XP so far. Every check gives {XP_FIRST_CHECK} XP, whatever the result.
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#ece9e3]" aria-hidden>
                <div
                  className="h-full rounded-full transition-[width] duration-1000 ease-out"
                  style={{ width: `${Math.max(4, Math.round(lvl.share * 100))}%`, background: `linear-gradient(90deg, ${RING.join(', ')})` }}
                />
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <StreakTile
              icon={<Flame className="size-8" lit={dayStreak > 0} />}
              value={dayStreak}
              unit={dayStreak === 1 ? 'day' : 'days'}
              note={questDone ? 'Quest done today' : 'Rest days count'}
            />
            <StreakTile
              icon={
                <span className="grid size-8 place-items-center rounded-full bg-[#efeaff] text-[#7b5be6]">
                  <CalendarIcon className="size-5" />
                </span>
              }
              value={months}
              unit={months === 1 ? 'month' : 'months'}
              note={months ? `Next from ${formatDay(nextCheckin(today()))}` : 'One check starts it'}
            />
          </div>
          <div className="mt-3">
            <PointsRow total={earnedPoints} onOpen={() => goTo('rewards')} />
          </div>
        </div>

        {/* What changed in the watch data */}
        {ruptures.length > 0 && <Spotted ruptures={ruptures} onSleep={() => open('sleep')} />}

        {/* Today's quest */}
        <div className="rounded-[22px] border border-line p-5" style={{ background: style.tint }}>
          {message && (
            <div className="mb-4 border-b border-ink/10 pb-4" aria-live="polite">
              <div className="flex flex-wrap items-center gap-2">
                <Label className="text-ink">{user ? `For ${firstName(user.name)}, today` : 'Today'}</Label>
                {message.source === 'claude' && (
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-muted">Written by Claude</span>
                )}
              </div>
              <p className="mt-1.5 text-lg leading-snug font-medium tracking-[-0.02em] text-balance">{message.message}</p>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Label className="text-ink">Today's quest</Label>
              <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: style.ink }}>
                {style.label}
              </span>
            </span>
            <span
              className={cx('rounded-full px-2.5 py-1 text-xs font-semibold', questDone ? 'bg-white text-[#2e8b46]' : 'text-[#8a5a00]')}
              style={questDone ? undefined : { background: 'linear-gradient(90deg, #ffe6a3, #ffd17a)' }}
            >
              {questDone ? `Done · +${XP_QUEST} XP` : `+${XP_QUEST} XP`}
            </span>
          </div>
          {quest ? (
            <>
              <p className="mt-3 text-2xl font-semibold tracking-[-0.03em]">{quest.title}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">{quest.why}</p>
              <details key={quest.kind} open={drift || undefined} className="group mt-2 text-sm text-muted">
                <summary className="w-fit cursor-pointer list-none underline decoration-line underline-offset-4 hover:text-ink">
                  Why this quest?
                </summary>
                {weeks.length >= 2 && (
                  <div className="mt-3 rounded-2xl bg-white/70 p-3">
                    <StepsTrend points={weeks} shadeLast={drift ? 4 : 0} shadeSince={stepsRupture?.since} before={before} />
                  </div>
                )}
                <ul className="mt-2 flex flex-col gap-1">
                  {quest.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                  <li>
                    {data?.source}
                    {data?.asOf && `, latest data ${formatDay(data.asOf, true)}`}.
                  </li>
                </ul>
              </details>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                {quest.kind !== 'none' && !questDone && <Button onClick={finishQuest}>I did it</Button>}
                {/* For the pitch only: ?demo in the address shows the switch. */}
                {showDemoSwitch && (
                  <Button variant="link" onClick={() => setShortNight((on) => !on)}>
                    {shortNight ? 'Back to the real data' : 'Demo: after a short night'}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <p className="mt-3 text-[15px] text-muted">Loading your watch data…</p>
          )}
        </div>

        {/* The next reward, the trophy case and the perks */}
        {next && (
          <NextReward
            achievement={next}
            onGo={nextZone && next.id !== 'roll' && next.id !== 'rest' && next.id !== 'regular' ? () => open(nextZone.id) : undefined}
            goLabel={nextZone ? `Open the ${nextZone.label.toLowerCase()} check` : undefined}
          />
        )}
        {/* Light up your body */}
        <div>
          <div className="flex items-baseline justify-between">
            <Label>Light up your body</Label>
            <span className="text-sm text-muted tabular-nums">{Math.round((lit.length / ZONES.length) * 100)} %</span>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {ZONES.map((zone) => {
              const state = states[zone.id]
              const on = state !== 'todo'
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => open(zone.id)}
                  title={`${zone.label}: ${on ? 'lit' : `+${XP_FIRST_CHECK} XP to light it`}`}
                  className="group flex flex-col items-center gap-1.5"
                >
                  <span
                    className={cx('relative grid size-12 place-items-center rounded-full transition-transform group-hover:scale-105', state === 'act' && 'lucide-breathe')}
                    style={{
                      background: on ? zone.color : '#fff',
                      color: on ? '#fff' : zone.color,
                      border: on ? 'none' : `1.5px dashed ${zone.color}66`,
                      boxShadow: on ? `0 6px 16px ${zone.color}40` : undefined,
                      ['--glow' as string]: `${zone.color}55`,
                    }}
                  >
                    <ZoneIcon name={zone.icon} className="size-6" />
                    {state === 'done' && (
                      <span className="absolute -right-0.5 -bottom-0.5 grid size-4 place-items-center rounded-full bg-white text-[#2e8b46] shadow">
                        <CheckIcon className="size-3" />
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] leading-tight text-muted">{zone.short}</span>
                </button>
              )
            })}
          </div>
        </div>

      </div>
      <CelebrationToast celebration={celebration} onDone={clearCelebration} />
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

/** The states as they stood before the last visit: zones not yet in the log count as to do. */
function beforeStates(log: GameLog, states: Record<ZoneId, ZoneState>): Record<ZoneId, ZoneState> {
  return Object.fromEntries(ZONES.map((zone) => [zone.id, log.firstDone[zone.id] ? states[zone.id] : 'todo'])) as Record<ZoneId, ZoneState>
}

/** Habits that shifted in the watch data, with the step that answers each. */
function Spotted({ ruptures, onSleep }: { ruptures: Rupture[]; onSleep: () => void }) {
  return (
    <div className="rounded-[22px] border border-[#f3d9a8] bg-[#fff8ea] p-5">
      <Label className="text-[#9a6200]">Spotted in your watch data</Label>
      <ul className="mt-2 flex flex-col gap-3">
        {ruptures.map((r) => (
          <li key={r.metric} className="flex items-start gap-3">
            <span
              aria-hidden
              className="mt-1 grid size-7 shrink-0 place-items-center rounded-full text-white"
              style={{ background: r.change < 0 ? '#f07c2b' : '#43a047' }}
            >
              <ZoneIcon name={r.metric === 'steps' ? 'steps' : 'moon'} className="size-4" />
            </span>
            <span className="leading-snug">
              <span className="block text-[15px]">{describeRupture(r)}</span>
              {r.metric === 'sleep' && r.change < 0 && (
                <button type="button" onClick={onSleep} className="mt-1 text-sm font-medium underline decoration-line underline-offset-4 hover:decoration-ink">
                  Keep a sleep diary
                </button>
              )}
              {r.metric === 'steps' && r.change < 0 && <span className="mt-0.5 block text-sm text-muted">Today's quest takes it from here.</span>}
              {r.change > 0 && <span className="mt-0.5 block text-sm text-muted">Keep it up.</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
