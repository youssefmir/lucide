// Navigation between the pages of Lucide: the landing page, the list of tests, one page per test,
// and the result. Paths: / (welcome), /tests (the list), /tests/<screen id> (a test), /result.
// next() and back() walk the flow in order; goTo() opens a screen; openTests() opens the list.
// The Hono server and Vite both answer index.html on these paths, so a page can be reloaded or shared.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

/** Changes the page inside a view transition when the browser has one (see index.css), else at once. */
function withTransition(change: () => void) {
  let reduced = false
  try {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    // Old browsers: no transition anyway.
  }
  // A hidden page can't run a transition (the browser aborts it): change at once.
  if (!reduced && document.visibilityState === 'visible' && typeof document.startViewTransition === 'function') {
    const transition = document.startViewTransition(() => flushSync(change))
    // An aborted transition only means no animation; the page has changed all the same.
    transition.ready.catch(() => {})
    transition.finished.catch(() => {})
  } else {
    change()
  }
}

/** The flow of the spec, in order. Each id is a folder in src/screens/. */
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
  'rewards',
  'profile',
] as const

export type ScreenId = (typeof SCREEN_IDS)[number]

/** The steps listed on the tests page, in the order of the flow. */
export const TEST_IDS = ['watch', 'hearing-test', 'hearing-simulator', 'vision', 'questionnaire'] as const

export type TestId = (typeof TEST_IDS)[number]

/** A page of the app: a screen, or the list of tests. */
export type Page = ScreenId | 'tests'

export function isScreenId(value: unknown): value is ScreenId {
  return typeof value === 'string' && (SCREEN_IDS as readonly string[]).includes(value)
}

export function isTestId(value: unknown): value is TestId {
  return typeof value === 'string' && (TEST_IDS as readonly string[]).includes(value)
}

export function nextScreen(id: ScreenId): ScreenId {
  if (id === 'result' || id === 'prevention' || id === 'rewards' || id === 'profile') return id
  const i = SCREEN_IDS.indexOf(id)
  return SCREEN_IDS[Math.min(i + 1, SCREEN_IDS.length - 1)]
}

export function previousScreen(id: ScreenId): ScreenId {
  const i = SCREEN_IDS.indexOf(id)
  return SCREEN_IDS[Math.max(i - 1, 0)]
}

/** The memory check: the watch, then the rest of the 14 factors, then the summary. */
export const MEMORY_TEST_IDS = ['watch', 'questionnaire'] as const

/**
 * Where "Next" leads. Memory: the watch, the rest, the summary. Hearing: the digits test, then the
 * dinner at 70. The dinner and the vision check end back on the checks, like the other checks.
 */
export function nextPage(from: Page): Page {
  if (from === 'welcome') return 'tests'
  if (from === 'tests') return TEST_IDS[0]
  if (from === 'watch') return 'questionnaire'
  if (from === 'hearing-test') return 'hearing-simulator'
  if (from === 'hearing-simulator' || from === 'vision') return 'tests'
  return nextScreen(from)
}

/** Where "Back" leads: the rest goes back to the watch, the dinner to the digits test, the rest to the checks. */
export function previousPage(from: Page): Page {
  if (from === 'welcome' || from === 'tests') return 'welcome'
  if (from === 'questionnaire') return 'watch'
  if (from === 'hearing-simulator') return 'hearing-test'
  return 'tests'
}

export function pathOf(page: Page): string {
  if (page === 'welcome') return '/'
  if (page === 'tests') return '/tests'
  if (page === 'result') return '/result'
  if (page === 'prevention') return '/prevention'
  if (page === 'fall-prevention') return '/prevention/falls'
  if (page === 'rewards') return '/rewards'
  if (page === 'profile') return '/profile'
  return `/tests/${page}`
}

export function pageOf(pathname: string): Page {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/tests') return 'tests'
  if (path === '/result') return 'result'
  if (path === '/prevention') return 'prevention'
  if (path === '/prevention/falls') return 'fall-prevention'
  if (path === '/rewards') return 'rewards'
  if (path === '/profile') return 'profile'
  const test = /^\/tests\/([^/]+)$/.exec(path)?.[1]
  if (isTestId(test)) return test
  return 'welcome'
}

export interface Navigation {
  /** The page shown. */
  page: Page
  /** The screen shown, or 'welcome' on the list of tests. */
  screen: ScreenId
  /** Opens the page after `from` (by default the page shown). */
  next: (from?: ScreenId) => void
  back: (from?: ScreenId) => void
  goTo: (id: ScreenId, fragment?: string) => void
  fragment: string
  openTests: () => void
  openMemoryChecks: () => void
}

const NavigationContext = createContext<Navigation | null>(null)

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<Page>(() => pageOf(location.pathname))
  const [fragment, setFragment] = useState(() => location.hash.slice(1))

  const open = useCallback((to: Page, mode: 'push' | 'replace' = 'push', anchor = '') => {
    // Keep the query string: ?member=, ?demo and ?debug live there.
    const url = `${pathOf(to)}${location.search}${anchor ? '#' + encodeURIComponent(anchor) : ''}`
    if (url === location.pathname + location.search + location.hash) return
    const withinPage = pathOf(to) === location.pathname
    if (mode === 'push') history.pushState(null, '', url)
    else history.replaceState(null, '', url)
    if (withinPage) {
      setFragment(anchor)
      window.scrollTo({ top: 0, behavior: 'instant' })
    } else {
      withTransition(() => {
        setPage(to)
        setFragment(anchor)
        window.scrollTo({ top: 0, behavior: 'instant' })
      })
    }
  }, [])

  useEffect(() => {
    const onPop = () =>
      withTransition(() => {
        setPage(pageOf(location.pathname))
        const anchor = location.hash.slice(1)
        setFragment(anchor)
        if (anchor !== 'mobility-check') window.scrollTo({ top: 0, behavior: 'instant' })
      })
    window.addEventListener('popstate', onPop)
    // Links from the single-page version (/#hearing-test) open the matching page.
    const hash = location.hash.slice(1)
    if (pageOf(location.pathname) === 'prevention' && !hash) open('tests', 'replace')
    else if (location.pathname === '/' && hash === 'prevention') open('tests', 'replace')
    else if (location.pathname === '/' && isTestId(hash)) open(hash, 'replace')
    else if (location.pathname === '/' && hash === 'result') open('result', 'replace')
    else if (location.pathname === '/' && hash === 'fall-prevention') open(hash, 'replace')
    return () => window.removeEventListener('popstate', onPop)
  }, [open])

  const goTo = useCallback((id: ScreenId, anchor?: string) => open(id, 'push', anchor), [open])
  const next = useCallback((from?: ScreenId) => open(nextPage(from ?? page)), [open, page])
  const back = useCallback((from?: ScreenId) => open(previousPage(from ?? page)), [open, page])
  const openTests = useCallback(() => open('tests'), [open])
  const openMemoryChecks = useCallback(() => open('tests', 'push', 'memory'), [open])

  const value = useMemo(
    () => ({ page, screen: page === 'tests' ? ('welcome' as const) : page, next, back, goTo, openTests, openMemoryChecks, fragment }),
    [page, fragment, next, back, goTo, openTests, openMemoryChecks],
  )
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>
}

export function useNavigation(): Navigation {
  const nav = useContext(NavigationContext)
  if (!nav) throw new Error('useNavigation must be used inside <NavigationProvider>')
  return nav
}
