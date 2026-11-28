// Small line icons for the avatar's zones and game pieces. 24-unit grid, 1.8 stroke, round caps.

import type { ZoneIcon as ZoneIconName } from './zones'

const PATHS: Record<ZoneIconName, string> = {
  brain:
    'M9.5 4.5a3 3 0 0 0-3 3v.4a3 3 0 0 0-2 2.8v.8a3 3 0 0 0 1.4 2.5v1a3 3 0 0 0 3 3h.6M14.5 4.5a3 3 0 0 1 3 3v.4a3 3 0 0 1 2 2.8v.8a3 3 0 0 1-1.4 2.5v1a3 3 0 0 1-3 3h-.6M12 5v14M9 9.5c1 0 1.8.6 2.2 1.4M15 9.5c-1 0-1.8.6-2.2 1.4',
  ear: 'M7.5 9a4.5 4.5 0 0 1 9 0c0 2.6-2.2 3.4-2.9 5.4-.5 1.6-1.1 3.6-3.4 3.6a2.6 2.6 0 0 1-2.6-2.6M10 9.3a2 2 0 0 1 4 .1c0 1.4-1.6 1.7-1.6 3',
  eye: 'M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6ZM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z',
  heart: 'M12 19.5s-7.5-4.6-7.5-10.2A4.1 4.1 0 0 1 12 7.1a4.1 4.1 0 0 1 7.5 2.2c0 5.6-7.5 10.2-7.5 10.2Z',
  lungs:
    'M12 4.5v6.5m0 0c-.9 1-2 1.6-3 1.6m3-1.6c.9 1 2 1.6 3 1.6M8.2 7.6C6.3 8.6 5 11.6 5 15.5c0 1.9 1 3 2.4 3 1.5 0 2.6-1.1 2.6-3v-4.2M15.8 7.6c1.9 1 3.2 4 3.2 7.9 0 1.9-1 3-2.4 3-1.5 0-2.6-1.1-2.6-3v-4.2',
  drop: 'M12 3.5s6 6.4 6 10.9a6 6 0 0 1-12 0c0-4.5 6-10.9 6-10.9ZM9.5 14.5a2.5 2.5 0 0 0 2.5 2.5',
  moon: 'M19.5 14.6A7.6 7.6 0 1 1 9.4 4.5a6.1 6.1 0 0 0 10.1 10.1Z',
  steps:
    'M8.2 3.8c1.5 0 2.4 1.8 2.4 4.1s-.9 4-2.4 4-2.4-1.7-2.4-4 .9-4.1 2.4-4.1ZM6.6 14.6h3.2M15.8 9.8c1.5 0 2.4 1.8 2.4 4.1s-.9 4-2.4 4-2.4-1.7-2.4-4 .9-4.1 2.4-4.1ZM14.2 20.6h3.2',
}

export function ZoneIcon({ name, className }: { name: ZoneIconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  )
}

export function Flame({ className, lit = true }: { className?: string; lit?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <linearGradient id="lucide-flame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#f0592b" />
          <stop offset="1" stopColor="#ffc53d" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.8c.6 2.7 3.9 4.6 3.9 8.9a4.9 4.9 0 0 1-9.8.2c0-2.3 1.3-3.6 2.3-5 .3 1.3.9 2.1 1.8 2.6.7-2.1.6-4.4 1.8-6.7Z"
        fill={lit ? 'url(#lucide-flame)' : '#d9d5cd'}
      />
      <path d="M12 20.6a3 3 0 0 1-3-3c0-1.6 1.6-2.5 2.2-4 .7 1 3.8 2 3.8 4a3 3 0 0 1-3 3Z" fill={lit ? '#fff3c4' : '#ebe8e2'} />
    </svg>
  )
}

export function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="5.5" width="16" height="14" rx="3" />
      <path d="M8 3.5v4M16 3.5v4M4 10h16M8.5 14l2 2 4-4" />
    </svg>
  )
}

export function TrophyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 4.5h8v4.8a4 4 0 0 1-8 0V4.5ZM8 6.5H5.5a2.5 2.5 0 0 0 2.6 3.2M16 6.5h2.5a2.5 2.5 0 0 1-2.6 3.2M12 13.3v3.2M8.5 19.5h7M9.5 16.5h5v3h-5z" />
    </svg>
  )
}

export function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="5.5" y="10.5" width="13" height="9" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </svg>
  )
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 12.5 4 4 8-9" />
    </svg>
  )
}

export const ACHIEVEMENT_PATHS = {
  star: 'M12 3.8l2.4 5 5.4.7-4 3.7 1 5.4L12 16l-4.8 2.6 1-5.4-4-3.7 5.4-.7L12 3.8Z',
  senses: 'M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6ZM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z',
  half: 'M12 3.5a8.5 8.5 0 1 0 0 17V3.5ZM12 3.5a8.5 8.5 0 0 1 0 17',
  whole: 'M12 4.2a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4ZM7 10.5h10M12 8.6V15m0 0-2.8 5M12 15l2.8 5',
  flame: 'M12 3c.6 2.7 3.9 4.6 3.9 8.9a4.9 4.9 0 0 1-9.8.2c0-2.3 1.3-3.6 2.3-5 .3 1.3.9 2.1 1.8 2.6.7-2.1.6-4.4 1.8-6.7Z',
  moon: 'M19.5 14.6A7.6 7.6 0 1 1 9.4 4.5a6.1 6.1 0 0 0 10.1 10.1Z',
  calendar: 'M6.5 5.5h11a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17V8a2.5 2.5 0 0 1 2.5-2.5ZM8 3.5v4M16 3.5v4M4 10h16M8.5 14l2 2 4-4',
} as const

export function AchievementGlyph({ name, className }: { name: keyof typeof ACHIEVEMENT_PATHS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={ACHIEVEMENT_PATHS[name]} />
    </svg>
  )
}

export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" />
    </svg>
  )
}

export const LOCK_PATH = 'M8 10.5h8a2.5 2.5 0 0 1 2.5 2.5v4a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 17v-4A2.5 2.5 0 0 1 8 10.5ZM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5'
