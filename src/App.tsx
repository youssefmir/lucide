import { useCallback, useEffect, useRef, useState } from 'react'
import { NavigationProvider, TEST_IDS, isTestId, useNavigation, type Page } from './navigation'
import { SCREENS } from './screens'
import { DebugMenu } from './shell/DebugMenu'
import { MemberCard } from './shell/MemberCard'
import { AuthScreen } from './shell/AuthScreen'
import { SourcesSheet } from './shell/SourcesSheet'
import { TestsPage } from './shell/TestsPage'
import { useReveal } from './shell/useReveal'
import { AuthProvider, useAuth } from './state/AuthContext'
import { CheckupProvider } from './state/CheckupContext'
import { Button, Label, cx, reveal } from './ui'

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

/** The pages in the top bar. The tests item stays lit on every test page. */
const NAV: { label: string; page: Page; active: (page: Page) => boolean }[] = [
  { label: 'Home', page: 'welcome', active: (p) => p === 'welcome' },
  { label: 'Tests', page: 'tests', active: (p) => p === 'tests' || isTestId(p) },
  { label: 'Result', page: 'result', active: (p) => p === 'result' },
]

/** The row above a test or the result: back to the list, and where the member is. */
function PageBar({ page }: { page: Page }) {
  const { openTests } = useNavigation()
  return (
    <div {...reveal()} className="flex items-center justify-between gap-4 pt-24 sm:px-6 sm:pt-28">
      <Button variant="link" onClick={openTests}>
        ← All tests
      </Button>
      <Label>{isTestId(page) ? `Step ${TEST_IDS.indexOf(page) + 1} of ${TEST_IDS.length}` : 'Your result'}</Label>
    </div>
  )
}

function PageView({ page }: { page: Page }) {
  if (page === 'tests') return <TestsPage />
  const Screen = SCREENS[page].component
  if (page === 'welcome') return <Screen />
  return (
    <>
      <PageBar page={page} />
      {/* A new key per page, so a test starts fresh when you open it again. */}
      <Screen key={page} />
    </>
  )
}

function Shell() {
  const { page, goTo, openTests } = useNavigation()
  const debug = useDebugMenu()
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const closeSources = useCallback(() => setSourcesOpen(false), [])
  useReveal()

  return (
    <div className="min-h-dvh px-3 pt-3 sm:px-4 sm:pt-4">
      {/* Its own view-transition name keeps the top bar still while the page changes beneath it. */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-20 px-6 pt-6 sm:px-8 sm:pt-7"
        style={{ viewTransitionName: 'lucide-header' }}
      >
        <div className="flex items-center justify-between gap-4 [&>*]:pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              debug.tap()
              goTo('welcome')
            }}
            className="h-11 rounded-full border border-line bg-white/80 px-5 text-lg font-medium tracking-[-0.03em] backdrop-blur select-none"
          >
            Lucide
          </button>
          <nav
            aria-label="Pages"
            className="hidden h-11 items-center gap-1 rounded-full border border-line bg-white/80 px-2 text-sm backdrop-blur sm:flex"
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
      <main className="mx-auto w-full max-w-[90rem]">
        <PageView page={page} />
      </main>
      <footer className="mx-auto mt-16 grid w-full max-w-[90rem] gap-6 border-t border-line py-10 sm:grid-cols-[1fr_auto] sm:px-6">
        <div className="flex flex-col gap-1.5 text-sm font-light text-muted">
          <Label>An orientation check-up, not a diagnosis</Label>
          <p>Lucide is a prevention check-up, not a medical device. Orientation tests, not a diagnosis.</p>
          <p>Each result points you to the right doctor and shows what Alan covers.</p>
          <p>Watch data: synthetic dataset from Thryve.</p>
          <p>Your mic and camera stay in your browser.</p>
        </div>
        <div>
          <Button variant="link" onClick={() => setSourcesOpen(true)}>
            Sources
          </Button>
        </div>
      </footer>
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
