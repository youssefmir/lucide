import { useCallback, useEffect, useRef, useState } from 'react'
import { NavigationProvider, isTestId, useNavigation, type Page } from './navigation'
import { SCREENS } from './screens'
import { DebugMenu } from './shell/DebugMenu'
import { MemberCard } from './shell/MemberCard'
import { AuthScreen } from './shell/AuthScreen'
import { SourcesSheet } from './shell/SourcesSheet'
import { TestsPage } from './shell/TestsPage'
import { useReveal } from './shell/useReveal'
import { AuthProvider, useAuth } from './state/AuthContext'
import { CheckupProvider } from './state/CheckupContext'
import { Button, cx } from './ui'
import { zoneById } from './screens/avatar/zones'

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

function MainNav() {
  const { page, openTests, goTo } = useNavigation()
  const checking = page === 'tests' || isTestId(page) || page === 'prevention' || page === 'fall-prevention'
  const links = [
    { label: 'Prevention', active: checking, open: openTests },
    { label: 'Rewards', active: page === 'rewards', open: () => goTo('rewards') },
    { label: 'Summary', active: page === 'result', open: () => goTo('result') },
  ]
  return (
    <nav aria-label="Main navigation" className="flex min-w-0 flex-1 justify-center gap-0.5 text-sm sm:gap-2">
      {links.map(({ label, active, open }) => (
        <button
          key={label}
          type="button"
          aria-current={active ? 'page' : undefined}
          onClick={open}
          className={cx('min-h-10 rounded-full px-2 text-[13px] sm:px-4 sm:text-sm', active ? 'bg-ink text-white' : 'text-ink hover:bg-panel')}
        >
          {label}
        </button>
      ))}
    </nav>
  )
}

/** The colour of each check's page: the hue of its organ on the avatar (screens/avatar/zones.ts). */
function pageHue(page: Page, fragment: string): string | undefined {
  if (page === 'watch' || page === 'questionnaire') return zoneById('memory').color
  if (page === 'hearing-test' || page === 'hearing-simulator') return zoneById('hearing').color
  if (page === 'vision') return zoneById('vision').color
  if (page === 'fall-prevention') return zoneById('falls').color
  if (page === 'prevention') {
    if (fragment === 'heart') return zoneById('heart').color
    if (fragment === 'diabetes') return zoneById('bloodSugar').color
    if (fragment === 'sleep') return zoneById('sleep').color
    if (fragment === 'breathing') return zoneById('breathing').color
  }
  return undefined
}

function rgb(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16)
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

const PAPER = 'linear-gradient(180deg, #fbf5ef, #f6f1ea)'

/**
 * A soft wash of colour behind every page of the app, on warm paper: never a grey page. The
 * prevention, rewards and summary pages mix the checks' colours; a check's page takes its own.
 */
function ColorBackdrop({ hue }: { hue?: string }) {
  const layers = hue
    ? [
        `radial-gradient(44% 48% at 8% 4%, rgba(${rgb(hue)}, 0.30), rgba(${rgb(hue)}, 0) 70%)`,
        `radial-gradient(38% 42% at 92% 8%, rgba(${rgb(hue)}, 0.22), rgba(${rgb(hue)}, 0) 70%)`,
        `radial-gradient(42% 46% at 72% 62%, rgba(${rgb(hue)}, 0.14), rgba(${rgb(hue)}, 0) 70%)`,
        'radial-gradient(30% 36% at 18% 72%, rgba(255, 210, 110, 0.20), rgba(255, 210, 110, 0) 70%)',
        PAPER,
      ]
    : [
        'radial-gradient(38% 42% at 12% 8%, rgba(255, 190, 150, 0.55), rgba(255, 190, 150, 0) 70%)',
        'radial-gradient(34% 40% at 88% 4%, rgba(165, 145, 255, 0.45), rgba(165, 145, 255, 0) 70%)',
        'radial-gradient(40% 46% at 62% 52%, rgba(130, 215, 195, 0.32), rgba(130, 215, 195, 0) 70%)',
        'radial-gradient(30% 36% at 22% 66%, rgba(255, 210, 110, 0.30), rgba(255, 210, 110, 0) 70%)',
        PAPER,
      ]
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden transition-[background] duration-500"
      style={{
        backgroundColor: '#f6f1ea',
        backgroundImage: layers.join(', '),
        backgroundSize: '100% 1300px',
        backgroundRepeat: 'no-repeat',
      }}
    />
  )
}

function PageView({ page }: { page: Page }) {
  if (page === 'tests') return <TestsPage />
  const Screen = SCREENS[page].component
  // A new key per page, so a test starts fresh when you open it again.
  return <Screen key={page} />
}

function Shell() {
  const { page, goTo, fragment } = useNavigation()
  const { user } = useAuth()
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
      className="h-11 shrink-0 rounded-full px-1 text-[17px] font-medium tracking-[-0.03em] select-none sm:border sm:border-line sm:bg-white/80 sm:px-5 sm:text-lg sm:backdrop-blur"
    >
      Lucide
    </button>
  )

  return (
    <div className={cx('relative min-h-dvh', app ? 'bg-page' : 'px-3 pt-3 sm:px-4 sm:pt-4')}>
      {app && <ColorBackdrop hue={pageHue(page, fragment)} />}
      {app ? (
        // Its own view-transition name keeps the top bar still while the page changes beneath it.
        <header
          className={cx(
            'sticky top-0 z-30 border-b backdrop-blur',
            'border-white/60 bg-white/60',
          )}
          style={{ viewTransitionName: 'lucide-header' }}
        >
          <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
            {wordmark}
            <MainNav />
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
            <div className="hidden rounded-full border border-line bg-white/85 px-1 shadow-sm backdrop-blur md:block">
              <MainNav />
            </div>
            <MemberCard />
          </div>
        </header>
      )}

      <main className={cx('relative mx-auto w-full', app ? 'max-w-6xl px-4 sm:px-6' : 'max-w-[90rem]')}>
        <PageView page={page} />
      </main>

      {!app && (
        <footer className="mx-auto mt-16 flex w-full max-w-[90rem] flex-wrap items-center justify-between gap-4 border-t border-line py-8 text-sm font-light text-muted sm:px-6">
          <p>{user?.demo && 'The demo uses illustrative watch data. '}Your mic and camera stay in your browser.</p>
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
