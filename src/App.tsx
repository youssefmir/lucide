import { useCallback, useEffect, useRef, useState } from 'react'
import { NavigationProvider, SCREEN_IDS, useNavigation } from './navigation'
import { SCREENS } from './screens'
import { DebugMenu } from './shell/DebugMenu'
import { MemberCard } from './shell/MemberCard'
import { AuthScreen } from './shell/AuthScreen'
import { AuthProvider, useAuth } from './state/AuthContext'
import { CheckupProvider } from './state/CheckupContext'
import { Label, cx } from './ui'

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

function Shell() {
  const { screen, goTo } = useNavigation()
  const debug = useDebugMenu()

  return (
    <div className="min-h-dvh px-3 pt-3 sm:px-4 sm:pt-4">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 px-6 pt-6 sm:px-8 sm:pt-7">
        <div className="flex items-center justify-between gap-4 [&>*]:pointer-events-auto">
          <button
            type="button"
            onClick={debug.tap}
            className="h-11 rounded-full border border-line bg-white/80 px-5 text-lg font-medium tracking-[-0.03em] backdrop-blur select-none"
          >
            Lucide
          </button>
          <nav
            aria-label="Sections"
            className="hidden h-11 items-center gap-1 rounded-full border border-line bg-white/80 px-2 text-sm backdrop-blur lg:flex"
          >
            {SCREEN_IDS.slice(1).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => goTo(id)}
                className={cx(
                  'rounded-full px-3.5 py-1.5 tracking-[0.02em] transition-colors',
                  id === screen ? 'bg-panel text-ink' : 'text-muted hover:text-ink',
                )}
              >
                {SCREENS[id].label}
              </button>
            ))}
          </nav>
          <MemberCard />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[90rem]">
        {SCREEN_IDS.map((id) => {
          const Section = SCREENS[id].component
          return <Section key={id} />
        })}
      </main>
      <footer className="mx-auto mt-16 flex w-full max-w-[90rem] flex-col gap-1 border-t border-line py-10 sm:px-6">
        <Label>An orientation check-up, not a diagnosis</Label>
        <p className="text-sm font-light text-muted">
          Lucide doesn't diagnose any condition. Each result points you to the right doctor and shows what Alan covers.
          Shares of dementia cases from the Lancet Commission on dementia, 2024.
        </p>
      </footer>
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
