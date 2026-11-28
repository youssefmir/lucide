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
import { useCheckup } from '../../state/CheckupContext'
import { Button } from '../../ui'
import { CelebrationToast, type Celebration } from './Celebrate'
import { ArrowIcon, Flame } from './icons'
import { Medal } from './Rewards'
import {
  achievements,
  level,
  nextReward,
  points,
  loadLog,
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
import { dailyQuest, weeklySteps, type DayValue } from './quest'
import { StepsTrend } from './StepsTrend'
import { describeRupture, findRuptures } from './ruptures'
import { useQuestData } from './useQuestData'
import { ZONES, zoneById, zoneStates, type ZoneId, type ZoneState } from './zones'

const AvatarBody = lazy(() => import('./AvatarBody').then((m) => ({ default: m.AvatarBody })))

const today = () => new Date().toISOString().slice(0, 10)
const RING = ['#7b5be6', '#2f9fd6', '#1fa38f', '#e0a400', '#f07c2b', '#e04e63']

function formatDay(day: string, withYear = false) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    ...(withYear && { year: 'numeric' }),
    timeZone: 'UTC',
  })
}

export function AvatarHub() {
  const showDemoSwitch = typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo')
  const { goTo, openMemoryChecks } = useNavigation()
  const { memberId, statuses, results, preventionNotes } = useCheckup()
  const states = useMemo(() => zoneStates({ statuses, results, preventionNotes }), [statuses, results, preventionNotes])
  const { data, build, loading } = useQuestData(memberId)
  const [log, setLog] = useState<GameLog>(() => loadLog(memberId))
  const [shortNight, setShortNight] = useState(false)
  const [showData, setShowData] = useState(false)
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

      <div className="flex flex-col lg:pt-4">
        {/* The line of the day: the page's main message */}
        <p className="text-[26px] leading-[1.18] font-medium tracking-[-0.03em] text-balance sm:text-[30px]" aria-live="polite">
          {message?.message ?? quest?.title ?? (loading ? 'Loading your day…' : 'Connect a watch, and Lucide sets you a quest each day from your own steps and sleep.')}
        </p>
        {message?.source === 'claude' && <p className="mt-2 text-sm text-muted">Written by Claude, from your check-up and your watch.</p>}
        {!loading && !data && (
          <Button className="mt-6 self-start" onClick={() => goTo('profile')}>
            Connect a data source
          </Button>
        )}

        {/* Today's quest */}
        {quest && (
          <div className="mt-8 border-t border-line pt-6">
            <p className="text-sm text-muted">{questDone ? "Today's quest, done" : "Today's quest"}</p>
            <p className="mt-1 text-xl font-semibold tracking-[-0.02em]">{quest.title}</p>
            <p className="mt-1 leading-relaxed text-muted">{quest.why}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              {quest.kind !== 'none' && !questDone && (
                <>
                  <Button onClick={finishQuest}>I did it</Button>
                  <span className="text-sm text-muted">+{XP_QUEST} XP</span>
                </>
              )}
              {weeks.length >= 2 && (
                <Button variant="link" onClick={() => setShowData((on) => !on)} aria-expanded={showData}>
                  {showData ? 'Hide the data' : 'See the data'}
                </Button>
              )}
              {/* For the pitch only: ?demo in the address shows the switch. */}
              {showDemoSwitch && (
                <Button variant="link" onClick={() => setShortNight((on) => !on)}>
                  {shortNight ? 'Back to the real data' : 'Demo: after a short night'}
                </Button>
              )}
            </div>
            {showData && (
              <div className="mt-6">
                <StepsTrend points={weeks} shadeLast={drift ? 4 : 0} shadeSince={stepsRupture?.since} before={before} />
                <p className="mt-3 text-sm text-muted">
                  {data?.source}
                  {data?.asOf && `, latest data ${formatDay(data.asOf, true)}`}.{' '}
                  <button type="button" onClick={() => goTo('profile')} className="underline decoration-ink/25 underline-offset-4 hover:text-ink">
                    Your data sources
                  </button>
                </p>
              </div>
            )}
          </div>
        )}

        {/* Other habits that shifted (the steps are the quest's business) */}
        {ruptures
          .filter((r) => r.metric !== 'steps' || quest?.kind !== 'drift')
          .map((r) => (
            <p key={r.metric} className="mt-6 border-t border-line pt-6 leading-relaxed">
              {describeRupture(r)}{' '}
              {r.metric === 'sleep' && r.change < 0 && (
                <button type="button" onClick={() => open('sleep')} className="underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
                  Keep a sleep diary
                </button>
              )}
            </p>
          ))}

        {/* Progress, in three plain figures */}
        <div className="mt-6 border-t border-line pt-6">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-lg font-semibold tracking-[-0.02em]">
              Level {lvl.level} <span className="font-normal text-muted">{lvl.title}</span>
            </p>
            <p className="text-sm text-muted">
              {lvl.toNext} XP to level {lvl.level + 1}
            </p>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#ece9e3]" aria-hidden>
            <div
              className="h-full rounded-full transition-[width] duration-1000 ease-out"
              style={{ width: `${Math.max(3, Math.round(lvl.share * 100))}%`, background: `linear-gradient(90deg, ${RING.join(', ')})` }}
            />
          </div>
          {(dayStreak > 0 || months > 0 || earnedPoints > 0) && (
            <p className="mt-4 flex flex-wrap items-center gap-x-1.5 leading-relaxed">
              {dayStreak > 0 && <Flame className="size-5" lit />}
              {[
                dayStreak > 0 && `${dayStreak}-day streak`,
                months > 0 && `${months} ${months === 1 ? 'month' : 'months'} of check-ins in a row`,
              ]
                .filter(Boolean)
                .join(', ')}
              {earnedPoints > 0 && (
                <>
                  {(dayStreak > 0 || months > 0) && ','}
                  <button type="button" onClick={() => goTo('rewards')} className="underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
                    {earnedPoints} Alan Play points
                  </button>
                </>
              )}
            </p>
          )}
        </div>

        {/* The next reward, in one line */}
        {next && (
          <button
            type="button"
            onClick={() => goTo('rewards')}
            className="group mt-6 flex w-full items-center gap-4 border-t border-line pt-6 text-left"
          >
            <Medal achievement={next} size={44} />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Next: {next.title}</span>
              <span className="block text-sm text-muted">
                {next.how}. {next.current} of {next.target}, +{next.points} points.
              </span>
            </span>
            <span className="text-muted transition-transform group-hover:translate-x-0.5">
              <ArrowIcon className="size-4" />
            </span>
          </button>
        )}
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
