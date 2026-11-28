import { useCallback, useEffect, useRef, useState } from 'react'
import { NavigationProvider, isTestId, useNavigation, type Page } from './navigation'
import { SCREENS } from './screens'
import { DebugMenu } from './shell/DebugMenu'
import { MemberCard } from './shell/MemberCard'
import { AuthScreen } from './shell/AuthScreen'
import { SourcesSheet } from './shell/SourcesSheet'
import { StepTracker } from './shell/StepTracker'
import { TestsPage } from './shell/TestsPage'
import { useReveal } from './shell/useReveal'
import { AuthProvider, useAuth } from './state/AuthContext'
import { CheckupProvider } from './state/CheckupContext'
import { Button, cx } from './ui'

function useDebugMenu() {
  const [open, setOpen] = useState(() => new URLSearchParams(window.location.search).has('debug'))
  const taps = useRef<number[]>([])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key === 'D' && !(e.target instanceof HTMLInputElement)) setOpen((o) => !o)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /** 5 taps within 2 seconds. */
  const tap = useCallback(() => {
    const now = Date.now()
    taps.current = [...taps.current.filter((t) => now - t < 2000), now]
    if (taps.current.length >= 5) {
      taps.current = []
      setOpen(true)
    }
  }, [])

  return { open, tap, close: useCallback(() => setOpen(false), []) }
}

/** The pages in the landing page's top bar. */
const NAV: { label: string; page: Page; active: (page: Page) => boolean }[] = [
  { label: 'Home', page: 'welcome', active: (p) => p === 'welcome' },
  { label: 'Tests', page: 'tests', active: (p) => p === 'tests' || isTestId(p) },
  { label: 'Prevention', page: 'prevention', active: (p) => p === 'prevention' || p === 'fall-prevention' },
  { label: 'Result', page: 'result', active: (p) => p === 'result' },
]

function PageView({ page }: { page: Page }) {
  if (page === 'tests') return <TestsPage />
  const Screen = SCREENS[page].component
  // A new key per page, so a test starts fresh when you open it again.
  return <Screen key={page} />
}

function Shell() {
  const { page, goTo, openTests } = useNavigation()
  const { user } = useAuth()
  const prevention = page === 'prevention' || page === 'fall-prevention'
  const debug = useDebugMenu()
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const closeSources = useCallback(() => setSourcesOpen(false), [])
  useReveal()

  // The landing page is a website; the tests, their list and the result are an app.
  const app = page !== 'welcome'
  const wordmark = (
    <button
      type="button"
      onClick={() => {
        debug.tap()
        goTo('welcome')
      }}
      className="h-11 shrink-0 rounded-full border border-line bg-white/80 px-5 text-lg font-medium tracking-[-0.03em] backdrop-blur select-none"
    >
      Lucide
    </button>
  )

  return (
    <div className={cx('min-h-dvh', app ? 'bg-page' : 'px-3 pt-3 sm:px-4 sm:pt-4')}>
      {app ? (
        // Its own view-transition name keeps the top bar still while the page changes beneath it.
        <header
          className="sticky top-0 z-30 border-b border-line bg-page/85 backdrop-blur"
          style={{ viewTransitionName: 'lucide-header' }}
        >
          <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-3 px-4 sm:px-6">
            {wordmark}
            {prevention ? (
              <nav aria-label="Prevention pages" className="flex flex-1 justify-center gap-3 text-sm">
                <Button variant="link" aria-current={page === 'prevention' ? 'page' : undefined} onClick={() => goTo('prevention')}>Health checks</Button>
                <Button variant="link" onClick={() => goTo('result')}>Summary</Button>
              </nav>
            ) : (
              <StepTracker />
            )}
            <MemberCard />
          </div>
        </header>
      ) : (
        <header
          className="pointer-events-none fixed inset-x-0 top-0 z-20 px-6 pt-6 sm:px-8 sm:pt-7"
          style={{ viewTransitionName: 'lucide-header' }}
        >
          <div className="flex items-center justify-between gap-4 [&>*]:pointer-events-auto">
            {wordmark}
            <nav
              aria-label="Pages"
              className="hidden h-11 items-center gap-1 rounded-full border border-line bg-white/80 px-2 text-sm backdrop-blur md:flex"
            >
              {NAV.map((item) => (
                <button
                  key={item.page}
                  type="button"
                  aria-current={item.active(page) ? 'page' : undefined}
                  onClick={() => (item.page === 'tests' ? openTests() : goTo(item.page as Exclude<Page, 'tests'>))}
                  className={cx(
                    'rounded-full px-3.5 py-1.5 tracking-[0.02em] transition-colors',
                    item.active(page) ? 'bg-panel text-ink' : 'text-muted hover:text-ink',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </nav>
            <MemberCard />
          </div>
        </header>
      )}

      <main className={cx('mx-auto w-full', app ? 'max-w-6xl px-4 sm:px-6' : 'max-w-[90rem]')}>
        <PageView page={page} />
      </main>

      {!app && (
        <footer className="mx-auto mt-16 flex w-full max-w-[90rem] flex-wrap items-center justify-between gap-4 border-t border-line py-8 text-sm font-light text-muted sm:px-6">
          <p>{user?.demo && 'The demo uses synthetic watch data from Thryve. '}Your mic and camera stay in your browser.</p>
          <Button variant="link" onClick={() => setSourcesOpen(true)}>
            Sources
          </Button>
        </footer>
      )}
      <SourcesSheet open={sourcesOpen} onClose={closeSources} />
      <DebugMenu open={debug.open} onClose={debug.close} />
    </div>
  )
}

function Gate() {
  const { user } = useAuth()
  if (!user) return <AuthScreen />
  return (
    <NavigationProvider>
      <Shell />
    </NavigationProvider>
  )
}

export default function App() {
  return (
    <CheckupProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </CheckupProvider>
  )
}
