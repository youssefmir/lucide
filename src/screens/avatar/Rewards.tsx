// The rewards: medals for achievements, the next reward to aim for, the trophy case and the Alan perks
// a member already has. Calm layout, colour kept for the medals (the reward moment).
//
// Achievements give Alan Play points, the points Alan Play already gives to spend in the Alan Shop
// (docs/ALAN.md). The perks are real benefits of Alan's cover, shown when the matching check is done:
// they are never presented as something the member earned.

import { useEffect, useState } from 'react'
import { Button, Label, cx } from '../../ui'
import { AchievementGlyph, ArrowIcon, CheckIcon, LockIcon } from './icons'
import type { Achievement } from './progress'
import type { ZoneId, ZoneState } from './zones'

const ALAN_PLAY = 'https://alan.com/play'

/** A medal: filled with its colour once earned; before, a white disc with a progress arc. */
export function Medal({ achievement: a, size = 56 }: { achievement: Achievement; size?: number }) {
  const r = size / 2 - 3
  const c = 2 * Math.PI * r
  const share = a.current / a.target
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        {a.unlocked ? (
          <>
            <defs>
              <linearGradient id={`medal-${a.id}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={a.color} stopOpacity={0.75} />
                <stop offset="1" stopColor={a.color} />
              </linearGradient>
            </defs>
            <circle cx={size / 2} cy={size / 2} r={size / 2 - 1} fill={`url(#medal-${a.id})`} />
            <circle cx={size / 2} cy={size / 2} r={size / 2 - 5} fill="none" stroke="#fff" strokeOpacity={0.45} strokeWidth={1.5} />
          </>
        ) : (
          <>
            <circle cx={size / 2} cy={size / 2} r={r} fill="#fff" stroke="#ebe8e2" strokeWidth={3} />
            {share > 0 && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={a.color}
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c * (1 - share)}
              />
            )}
          </>
        )}
      </svg>
      <span className="relative" style={{ color: a.unlocked ? '#fff' : '#b9b4aa' }}>
        <AchievementGlyph name={a.icon} className={size >= 72 ? 'size-9' : 'size-6'} />
      </span>
      {a.unlocked && size < 72 && (
        <span className="absolute -right-0.5 -bottom-0.5 grid size-[18px] place-items-center rounded-full bg-white text-[#2e8b46] shadow">
          <CheckIcon className="size-3" />
        </span>
      )}
    </span>
  )
}

/** The one reward to aim for next, with its progress and the step that moves it. */
export function NextReward({ achievement: a, onGo, goLabel }: { achievement: Achievement; onGo?: () => void; goLabel?: string }) {
  return (
    <div className="flex items-center gap-4 rounded-[22px] border border-line bg-white p-4">
      <Medal achievement={a} size={64} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <Label>Next reward</Label>
          <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: `${a.color}1a`, color: a.color }}>
            +{a.points} points
          </span>
        </div>
        <p className="mt-1 text-lg font-semibold tracking-[-0.02em]">{a.title}</p>
        <p className="text-sm text-muted">{a.how}</p>
        <div className="mt-2 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ece9e3]" aria-hidden>
            <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(a.current / a.target) * 100}%`, background: a.color }} />
          </div>
          <span className="text-xs text-muted tabular-nums">
            {a.current} of {a.target}
          </span>
        </div>
      </div>
      {onGo && goLabel && (
        <button
          type="button"
          onClick={onGo}
          aria-label={goLabel}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-white transition-colors hover:bg-ink/85"
        >
          <ArrowIcon className="size-4" />
        </button>
      )}
    </div>
  )
}

/** Every achievement, earned and to come. Tap one for its card. */
export function TrophyCase({ list, total }: { list: Achievement[]; total: number }) {
  const [open, setOpen] = useState<Achievement | null>(null)
  const earned = list.filter((a) => a.unlocked).length
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <Label>Achievements</Label>
        <span className="text-sm text-muted">
          {earned} of {list.length} · <span className="font-medium text-ink">{total}</span> points
        </span>
      </div>
      <ul className="mt-3 grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-7">
        {list.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => setOpen(a)}
              aria-label={`${a.title}, ${a.unlocked ? 'earned' : `${a.current} of ${a.target}`}. ${a.how}.`}
              className="group flex w-full flex-col items-center gap-1.5 text-center"
            >
              <span className="transition-transform group-hover:scale-105">
                <Medal achievement={a} />
              </span>
              <span className={cx('text-[11px] leading-tight', a.unlocked ? 'font-medium text-ink' : 'text-muted')}>{a.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <AchievementSheet achievement={open} onClose={() => setOpen(null)} />
    </div>
  )
}

function AchievementSheet({ achievement: a, onClose }: { achievement: Achievement | null; onClose: () => void }) {
  useEffect(() => {
    if (!a) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [a, onClose])
  if (!a) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/20 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievement-title"
        className="lucide-pop w-full max-w-sm rounded-t-[28px] bg-white p-6 text-center sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center">
          <Medal achievement={a} size={96} />
        </div>
        <p className="mt-4 text-sm font-medium" style={{ color: a.color }}>
          {a.unlocked ? 'Earned' : `${a.current} of ${a.target}`}
        </p>
        <h3 id="achievement-title" className="mt-1 text-2xl font-semibold tracking-[-0.03em]">
          {a.title}
        </h3>
        <p className="mt-1 text-muted">{a.how}.</p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold" style={{ background: `${a.color}1a`, color: a.color }}>
          {a.unlocked ? <CheckIcon className="size-3.5" /> : <LockIcon className="size-3.5" />}+{a.points} Alan Play points
        </p>
        <p className="mt-3 text-xs text-muted">Alan Play points are spent in the Alan Shop.</p>
        <div className="mt-5 flex justify-center">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}

/** The member's points, and where they go. */
export function PointsRow({ total }: { total: number }) {
  return (
    <a
      href={ALAN_PLAY}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#fff4d6] to-[#ffe9e0] px-4 py-3"
    >
      <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-[#ffc53d] to-[#f0592b] text-[11px] font-bold text-white">P</span>
      <span className="leading-tight">
        <span className="block text-lg font-semibold tracking-[-0.02em]">
          {total} <span className="text-sm font-normal text-muted">Alan Play points</span>
        </span>
        <span className="block text-xs text-muted">To spend in the Alan Shop</span>
      </span>
      <span className="ml-auto text-muted transition-transform group-hover:translate-x-0.5">
        <ArrowIcon className="size-4" />
      </span>
      <span className="sr-only">(opens Alan Play in a new tab)</span>
    </a>
  )
}

/** Real benefits of Alan's cover (docs/ALAN.md), shown once the matching check is done. */
const PERKS: { zone: ZoneId; title: string; detail: string }[] = [
  { zone: 'vision', title: 'Class A glasses at €0', detail: "In the Alan Shop, with a valid prescription (100 % Santé, France's zero out-of-pocket scheme)." },
  { zone: 'vision', title: 'Up to 20 % off lenses', detail: 'And 15 % off class B frames at partner opticians.' },
  { zone: 'hearing', title: 'Class I hearing aids at €0', detail: 'Under 100 % Santé, renewable every 4 years.' },
]

export function Perks({ states }: { states: Record<ZoneId, ZoneState> }) {
  const shown = PERKS.filter((p) => states[p.zone] !== 'todo')
  if (!shown.length) return null
  return (
    <div>
      <Label>Included in your Alan cover</Label>
      <ul className="mt-2">
        {shown.map((p) => (
          <li key={p.title} className="flex items-start gap-3 border-b border-line py-3 last:border-b-0">
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#e6f4ea] text-[#2e8b46]">
              <CheckIcon className="size-3.5" />
            </span>
            <span className="leading-snug">
              <span className="block font-medium">{p.title}</span>
              <span className="block text-sm text-muted">{p.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
