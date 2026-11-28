// Rewards: the member's Alan Play points, level and streaks, the next reward, every achievement with
// its progress, and the benefits of Alan's cover they can use now. Reached from the top bar and from
// the prevention page.
//
// Achievements give Alan Play points, the points Alan Play gives to spend in the Alan Shop
// (docs/ALAN.md). The point amounts are Lucide's proposal for the integration.

import { useNavigation } from '../../navigation'
import { Button, Label, cx } from '../../ui'
import { ArrowIcon, CalendarIcon, Flame } from '../avatar/icons'
import { Perks } from '../avatar/Rewards'
import { useAuth } from '../../state/AuthContext'
import { Stamp } from './Stamp'
import { today, useGame } from '../avatar/useGame'
import { nextCheckin } from '../avatar/progress'
import { ZONES } from '../avatar/zones'

const ALAN_PLAY = 'https://alan.com/play'

function formatDay(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
}

export default function RewardsScreen() {
  const { openTests, goTo, openMemoryChecks } = useNavigation()
  const { user } = useAuth()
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
      <p className="mt-3 max-w-xl text-base text-muted">Every check and every quest counts. Each stamp earns Alan Play points.</p>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        {/* Points, as a wallet pass */}
        <div
          className="relative flex flex-col overflow-hidden rounded-[26px] text-white"
          style={{
            background: 'linear-gradient(135deg, #f0592b, #ff9a3c 55%, #ffc75c)',
            WebkitMask: 'radial-gradient(circle 13px at 0 66%, #0000 98%, #000) left / 51% 100% no-repeat, radial-gradient(circle 13px at 100% 66%, #0000 98%, #000) right / 51% 100% no-repeat',
            mask: 'radial-gradient(circle 13px at 0 66%, #0000 98%, #000) left / 51% 100% no-repeat, radial-gradient(circle 13px at 100% 66%, #0000 98%, #000) right / 51% 100% no-repeat',
          }}
        >
          <div aria-hidden className="absolute -top-16 -right-12 size-56 rounded-full bg-white/12" />
          <div className="relative flex basis-[66%] flex-col justify-between p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs tracking-[0.18em] text-white/85 uppercase">Alan Play</span>
              <span className="font-mono text-xs tracking-[0.18em] text-white/70 uppercase">{user ? user.name : 'Member'}</span>
            </div>
            <div>
              <p className="text-6xl leading-none font-semibold tracking-[-0.04em] tabular-nums">{game.points}</p>
              <p className="mt-2 text-white/85">points, from {earned.length} of {game.badges.length} stamps</p>
            </div>
          </div>
          <div aria-hidden className="relative mx-6 border-t-2 border-dashed border-white/45" />
          <div className="relative flex basis-[34%] items-center justify-between gap-3 px-6 py-4">
            <span className="text-sm text-white/90">To spend in the Alan Shop</span>
            <a
              href={ALAN_PLAY}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold whitespace-nowrap text-[#c2410c] transition-colors hover:bg-white/90"
            >
              Open Alan Play <ArrowIcon className="size-3.5" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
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

      {/* The prevention passport */}
      <div
        className="relative mt-10 overflow-hidden rounded-[28px] border border-[#e8dfcf] p-6 sm:p-8"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(214, 196, 160, 0.10) 0 1px, transparent 1px) 0 0 / 14px 14px, linear-gradient(180deg, #fffaf1, #fbf4e6)',
        }}
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e8dfcf] pb-4">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-[#9b8c70] uppercase">Lucide · Prevention passport</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em]">{earned.length} of {game.badges.length} stamps</h2>
          </div>
          {game.log.joined && (
            <p className="font-mono text-xs tracking-[0.14em] text-[#9b8c70] uppercase">Issued {formatDay(game.log.joined)}</p>
          )}
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {game.badges.map((a) => {
            const isNext = !a.unlocked && game.next?.id === a.id
            return (
              <li key={a.id} className="flex flex-col items-center text-center">
                <div className="relative">
                  <Stamp achievement={a} earnedOn={game.log.stamps?.[a.id]} next={isNext} />
                  {isNext && (
                    <span className="absolute -right-2 bottom-3 rotate-6 rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                      Next
                    </span>
                  )}
                </div>
                <p className={cx('mt-2 max-w-40 text-sm leading-snug', a.unlocked ? 'text-ink' : 'text-muted')}>{a.how}</p>
                {isNext && actionable && nextZone && (
                  <button type="button" onClick={openZone} className="mt-1.5 text-sm font-medium underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
                    Open the {nextZone.label.toLowerCase()} check
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      <div className="mt-12 max-w-2xl">
        <Perks states={game.states} />
      </div>
    </section>
  )
}
