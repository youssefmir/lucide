// The immediate reward: a short burst of confetti in the zones' colours, and a toast that says what
// was earned. It plays once per event and respects reduced motion (the toast alone).

import { useEffect, useMemo, useState } from 'react'
import { ZONES } from './zones'

export interface Celebration {
  id: number
  title: string
  detail: string
}

const COLORS = ZONES.map((zone) => zone.color)

function Burst() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2 + Math.random() * 0.4
        const distance = 90 + Math.random() * 120
        return {
          color: COLORS[i % COLORS.length],
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance - 40,
          rotate: Math.random() * 540 - 270,
          size: 6 + Math.random() * 5,
          round: i % 3 === 0,
          delay: Math.random() * 80,
        }
      }),
    [],
  )
  return (
    <div aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 motion-reduce:hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="lucide-confetti absolute block"
          style={
            {
              width: p.size,
              height: p.round ? p.size : p.size * 0.45,
              borderRadius: p.round ? '999px' : '2px',
              background: p.color,
              animationDelay: `${p.delay}ms`,
              '--x': `${p.x}px`,
              '--y': `${p.y}px`,
              '--r': `${p.rotate}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}

export function CelebrationToast({ celebration, onDone }: { celebration: Celebration | null; onDone: () => void }) {
  const [shown, setShown] = useState<Celebration | null>(null)
  useEffect(() => {
    if (!celebration) return
    setShown(celebration)
    const timer = window.setTimeout(() => {
      setShown(null)
      onDone()
    }, 2800)
    return () => window.clearTimeout(timer)
  }, [celebration, onDone])

  if (!shown) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-8 z-50 flex justify-center px-4" role="status" aria-live="polite">
      <div className="relative">
        <Burst key={shown.id} />
        <div key={`t${shown.id}`} className="lucide-pop flex items-center gap-3 rounded-full border border-line bg-white py-2 pr-5 pl-2 shadow-[0_10px_30px_rgba(26,26,26,0.12)]">
          <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-[#ffc53d] to-[#f0592b] text-sm font-semibold text-white">
            XP
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold">{shown.title}</p>
            <p className="text-xs text-muted">{shown.detail}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
