// Rewards: the member's Alan Play points, level and streaks, the next reward, every achievement with
// its progress, and the benefits of Alan's cover they can use now. Reached from the top bar and from
// the prevention page.
//
// Achievements give Alan Play points, the points Alan Play gives to spend in the Alan Shop
// (docs/ALAN.md). The point amounts are Lucide's proposal for the integration.

import { useNavigation } from '../../navigation'
import { Button, Label, cx } from '../../ui'
import { CalendarIcon, CheckIcon, Flame, LockIcon } from '../avatar/icons'
import { Medal, NextReward, Perks } from '../avatar/Rewards'
import { today, useGame } from '../avatar/useGame'
import { nextCheckin } from '../avatar/progress'
import { ZONES } from '../avatar/zones'

const ALAN_PLAY = 'https://alan.com/play'

function formatDay(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
}

export default function RewardsScreen() {
  const { openTests, goTo, openMemoryChecks } = useNavigation()
  const game = useGame()
  const earned = game.badges.filter((a) => a.unlocked)
  const nextZone = ZONES.find((zone) => game.states[zone.id] === 'todo')
  const actionable = game.next && !game.next.takesTime && game.next.id !== 'rest'

  function openZone() {
    if (!nextZone) return
    if (nextZone.target.kind === 'memory') openMemoryChecks()
    else goTo(nextZone.target.id, nextZone.target.fragment)
  }

  return (
    <section className="mx-auto w-full max-w-6xl pt-6 pb-20 sm:pt-10">
      <Button variant="link" onClick={openTests}>
        ← Prevention
      </Button>
      <h1 className="mt-4 text-[32px] leading-[1.08] font-medium tracking-[-0.04em] sm:text-[44px]">Your rewards</h1>
      <p className="mt-3 max-w-xl text-base text-muted">Every check and every quest counts. Achievements earn Alan Play points.</p>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        {/* Points */}
        <div className="relative overflow-hidden rounded-[28px] p-6 text-white" style={{ background: 'linear-gradient(135deg, #f0592b, #ffb03a 55%, #ffd36b)' }}>
          <div aria-hidden className="absolute -top-10 -right-10 size-48 rounded-full bg-white/15" />
          <div aria-hidden className="absolute -right-4 -bottom-16 size-40 rounded-full bg-white/10" />
          <p className="relative text-sm font-medium text-white/85">Alan Play points</p>
          <p className="relative mt-1 text-6xl font-semibold tracking-[-0.04em] tabular-nums">{game.points}</p>
          <p className="relative mt-1 text-white/85">
            From {earned.length} of {game.badges.length} achievements. To spend in the Alan Shop.
          </p>
          <a
            href={ALAN_PLAY}
            target="_blank"
            rel="noopener noreferrer"
            className="relative mt-5 inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#c2410c] transition-colors hover:bg-white/90"
          >
            Open Alan Play<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>

        {/* Level and streaks */}
        <div className="grid gap-3 rounded-[28px] border border-white/70 bg-white/80 p-5 backdrop-blur">
          <div className="flex items-center justify-between">
            <div>
              <Label>Level {game.level.level}</Label>
              <p className="mt-1 text-2xl font-semibold tracking-[-0.03em]" style={{ color: '#7b5be6' }}>
                {game.level.title}
              </p>
            </div>
            <p className="text-sm text-muted tabular-nums">{game.xp} XP</p>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#ece9e3]" aria-hidden>
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max(4, Math.round(game.level.share * 100))}%`, background: 'linear-gradient(90deg, #7b5be6, #2f9fd6, #1fa38f, #e0a400, #f07c2b, #e04e63)' }}
            />
          </div>
          <p className="text-sm text-muted">
            {game.level.toNext} XP to level {game.level.level + 1}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#fff4ea] px-3 py-2.5">
              <Flame className="size-7" lit={game.days > 0} />
              <span className="leading-tight">
                <span className="block font-semibold">
                  {game.days} {game.days === 1 ? 'day' : 'days'}
                </span>
                <span className="block text-xs text-muted">Rest days count</span>
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#f1edff] px-3 py-2.5">
              <span className="text-[#7b5be6]">
                <CalendarIcon className="size-6" />
              </span>
              <span className="leading-tight">
                <span className="block font-semibold">
                  {game.months} {game.months === 1 ? 'month' : 'months'}
                </span>
                <span className="block text-xs text-muted">Next from {formatDay(nextCheckin(today()))}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {game.next && (
        <div className="mt-4">
          <NextReward
            achievement={game.next}
            onGo={actionable && nextZone ? openZone : undefined}
            goLabel={nextZone ? `Open the ${nextZone.label.toLowerCase()} check` : undefined}
          />
        </div>
      )}

      {/* Achievements */}
      <h2 className="mt-12 text-2xl font-medium tracking-[-0.03em]">Achievements</h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {game.badges.map((a) => (
          <li
            key={a.id}
            className={cx('flex items-center gap-4 rounded-[22px] border p-4', a.unlocked ? 'border-white/70 bg-white' : 'border-white/50 bg-white/60')}
          >
            <Medal achievement={a} size={60} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{a.title}</p>
                <span
                  className="flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
                  style={{ background: `${a.color}1a`, color: a.color }}
                >
                  {a.unlocked ? <CheckIcon className="size-3" /> : <LockIcon className="size-3" />}+{a.points}
                </span>
              </div>
              <p className="text-sm text-muted">{a.how}</p>
              {!a.unlocked && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#ece9e3]" aria-hidden>
                    <div className="h-full rounded-full" style={{ width: `${(a.current / a.target) * 100}%`, background: a.color }} />
                  </div>
                  <span className="text-xs text-muted tabular-nums">
                    {a.current}/{a.target}
                  </span>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-12 max-w-2xl">
        <Perks states={game.states} />
      </div>
    </section>
  )
}
