// A passport stamp for an achievement. Earned: inked in the achievement's colour, a little rotated,
// with its month and its points. To come: a dotted outline with the progress so far.
// Inspired by the stamp passports of national parks, here for a prevention journey.

import { ACHIEVEMENT_PATHS, LOCK_PATH } from '../avatar/icons'
import type { Achievement } from '../avatar/progress'

/** A stable small rotation per achievement, so the page looks stamped by hand. */
function tilt(id: string) {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 997
  return (h % 17) - 8
}

function month(day?: string) {
  if (!day) return ''
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase()
}

export function Stamp({ achievement: a, earnedOn, next = false, size = 132 }: { achievement: Achievement; earnedOn?: string; next?: boolean; size?: number }) {
  const c = size / 2
  const outer = c - 4
  // The text runs between the outer edge and the inner ring: the top line outside its path, the bottom
  // line inside its path, so both read upright.
  const ring = outer - 21
  const topR = outer - 14
  const bottomR = outer - 6
  const glyph = size * 0.22
  const id = `stamp-${a.id}`
  const ink = a.unlocked ? a.color : next ? '#a39d92' : '#c9c3b8'
  const top = a.title.toUpperCase()
  const bottom = a.unlocked ? `LUCIDE · ${month(earnedOn) || 'EARNED'}` : `${a.current} OF ${a.target}`

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={a.unlocked ? `${a.title}, earned${earnedOn ? ` in ${month(earnedOn).toLowerCase()}` : ''}, ${a.points} points` : `${a.title}, ${a.current} of ${a.target}. ${a.how}.`}
      style={{ transform: a.unlocked ? `rotate(${tilt(a.id)}deg)` : undefined }}
      className="overflow-visible"
    >
      <defs>
        <path id={`${id}-top`} d={`M ${c - topR} ${c} A ${topR} ${topR} 0 0 1 ${c + topR} ${c}`} />
        <path id={`${id}-bottom`} d={`M ${c - bottomR} ${c} A ${bottomR} ${bottomR} 0 0 0 ${c + bottomR} ${c}`} />
        <filter id={`${id}-ink`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed={a.id.length * 7} result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.8 1.95" result="speckle" />
          <feComposite in="SourceGraphic" in2="speckle" operator="in" />
        </filter>
      </defs>
      <g filter={a.unlocked ? `url(#${id}-ink)` : undefined} opacity={a.unlocked ? 0.96 : 1}>
        <circle cx={c} cy={c} r={outer} fill={a.unlocked ? `${a.color}0d` : 'none'} stroke={ink} strokeWidth={a.unlocked ? 3.4 : 1.6} strokeDasharray={a.unlocked ? undefined : '3 5'} />
        <circle cx={c} cy={c} r={ring} fill="none" stroke={ink} strokeWidth={a.unlocked ? 1.2 : 1} strokeOpacity={a.unlocked ? 1 : 0.6} />
        <text fill={ink} fontSize={size * 0.083} fontWeight={700} letterSpacing={size * 0.012} textAnchor="middle" fontFamily="var(--font-mono)">
          <textPath href={`#${id}-top`} startOffset="50%">
            {top}
          </textPath>
        </text>
        <text fill={ink} fontSize={size * 0.068} fontWeight={600} letterSpacing={size * 0.01} textAnchor="middle" fontFamily="var(--font-mono)">
          <textPath href={`#${id}-bottom`} startOffset="50%">
            {bottom}
          </textPath>
        </text>
        <g transform={`translate(${c - glyph / 2} ${c - glyph * 0.95}) scale(${glyph / 24})`}>
          <path
            d={a.unlocked || next ? ACHIEVEMENT_PATHS[a.icon] : LOCK_PATH}
            fill="none"
            stroke={ink}
            strokeWidth={a.unlocked ? 2 : 1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <text x={c} y={c + size * 0.16} fill={ink} fontSize={size * 0.1} fontWeight={700} textAnchor="middle" fontFamily="var(--font-sans)">
          +{a.points}
        </text>
      </g>
    </svg>
  )
}
