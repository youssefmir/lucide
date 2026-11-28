// Navigation on the single page: every screen is a section, in the order of the flow.
// next() and goTo() scroll to a section; `screen` is the section in view.
// Shared module: final after issue 01, read-only for the other issues.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

/** The flow of the spec, in order. Each id is a folder in src/screens/ and the anchor of its section. */
export const SCREEN_IDS = [
  'welcome',
  'watch',
  'hearing-test',
  'hearing-simulator',
  'vision',
  'questionnaire',
  'result',
  'prevention',
  'fall-prevention',
] as const

export type ScreenId = (typeof SCREEN_IDS)[number]

export function isScreenId(value: unknown): value is ScreenId {
  return typeof value === 'string' && (SCREEN_IDS as readonly string[]).includes(value)
}

export function nextScreen(id: ScreenId): ScreenId {
  if (id === 'result' || id === 'prevention') return id
  const i = SCREEN_IDS.indexOf(id)
  return SCREEN_IDS[Math.min(i + 1, SCREEN_IDS.length - 1)]
}

export function previousScreen(id: ScreenId): ScreenId {
  const i = SCREEN_IDS.indexOf(id)
  return SCREEN_IDS[Math.max(i - 1, 0)]
}

export interface Navigation {
  /** The section in view. */
  screen: ScreenId
  /** Scrolls to the section after `from` (by default the one in view). */
  next: (from?: ScreenId) => void
  back: (from?: ScreenId) => void
  goTo: (id: ScreenId) => void
}

const NavigationContext = createContext<Navigation | null>(null)

function scrollToSection(id: ScreenId) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  history.replaceState(null, '', `#${id}`)
}

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<ScreenId>('welcome')

  // Track the section in view.
  useEffect(() => {
    const sections = SCREEN_IDS.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el)
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting && isScreenId(e.target.id))
        if (visible.length) setScreen(visible[0].target.id as ScreenId)
      },
      { rootMargin: '-40% 0px -55% 0px' },
    )
    sections.forEach((s) => observer.observe(s))
    // Open on the anchor of the URL, if any.
    const hash = location.hash.slice(1)
    if (isScreenId(hash)) document.getElementById(hash)?.scrollIntoView()
    return () => observer.disconnect()
  }, [])

  const goTo = useCallback((id: ScreenId) => scrollToSection(id), [])
  const next = useCallback((from?: ScreenId) => scrollToSection(nextScreen(from ?? screen)), [screen])
  const back = useCallback((from?: ScreenId) => scrollToSection(previousScreen(from ?? screen)), [screen])

  const value = useMemo(() => ({ screen, next, back, goTo }), [screen, next, back, goTo])
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>
}

export function useNavigation(): Navigation {
  const nav = useContext(NavigationContext)
  if (!nav) throw new Error('useNavigation must be used inside <NavigationProvider>')
  return nav
}
