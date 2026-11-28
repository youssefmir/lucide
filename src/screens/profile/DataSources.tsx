// The member's data sources, one row each: a watch through Thryve, Google Health, an Apple Health
// export. A row says what the source brings and where it stands; Connect opens the consent and the
// connection right in the row. What a source returns feeds today's quest, the habit changes Lucide
// spots and the summary. Thryve reaches more than 500 devices and apps (docs/FACTS.md, section 10).
// The demo members' data is synthetic, provided by Thryve.

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import type { WearableSummary } from '../../../server/thryve'
import { DEMO_MEMBERS } from '../../members'
import { useAuth } from '../../state/AuthContext'
import { Button, cx } from '../../ui'
import { APPLE_EXPORT_LIMIT } from '../watch/appleHealth'
import { WearableReadings } from '../watch/WearableReadings'

type SourceState = 'loading' | 'off' | 'connected' | 'demo' | 'imported'

const STATE_LABEL: Record<SourceState, string> = {
  loading: '',
  off: 'Not connected',
  connected: 'Connected',
  demo: 'Demo data',
  imported: 'Imported',
}

const live = (state: SourceState) => state === 'connected' || state === 'demo' || state === 'imported'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  )
}

const WATCH = (
  <Icon>
    <rect x="7" y="6" width="10" height="12" rx="3" />
    <path d="M9 6l.6-3h4.8l.6 3M9 18l.6 3h4.8l.6-3M12 9.5V12l1.6 1" />
  </Icon>
)
const PULSE = (
  <Icon>
    <path d="M3 12h4l2-5 4 10 2-5h6" />
  </Icon>
)
const PHONE = (
  <Icon>
    <rect x="6" y="2.5" width="12" height="19" rx="3" />
    <path d="M12 15.6s-3-1.8-3-3.9a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 2.1-3 3.9-3 3.9z" />
  </Icon>
)

function SourceRow({ icon, hue, name, detail, state, actionLabel, open, onToggle, children }: {
  icon: ReactNode
  hue: string
  name: string
  detail: string
  state: SourceState
  /** The button that opens the row; none when the source can't be used here. */
  actionLabel?: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <li className="border-b border-line py-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl" style={{ background: `${hue}1c`, color: hue }}>
          {icon}
        </span>
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-lg font-medium tracking-[-0.02em]">{name}</p>
          <p className="leading-snug text-muted">{detail}</p>
        </div>
        <div className="flex items-center gap-4 pl-16 sm:pl-0">
          {state !== 'loading' && (
            <span className={cx('flex items-center gap-1.5 text-sm', live(state) ? 'text-ink' : 'text-muted')}>
              {live(state) && <span aria-hidden className="size-2 rounded-full bg-lever-green" />}
              {STATE_LABEL[state]}
            </span>
          )}
          {actionLabel && (
            <Button variant="secondary" className="h-11 px-5 text-[15px]" aria-expanded={open} onClick={onToggle}>
              {open ? 'Close' : actionLabel}
            </Button>
          )}
        </div>
      </div>
      {open && <div className="mt-5 grid gap-4 sm:pl-16">{children}</div>}
    </li>
  )
}

function Consent({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input className="mt-0.5 size-5 shrink-0 accent-ink" type="checkbox" checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
      <span>{children}</span>
    </label>
  )
}

async function request(base: string, path: string, options?: RequestInit) {
  const response = await fetch(base + path, { cache: 'no-store', ...options })
  if (!response.ok) throw new Error('Request failed')
  return response
}

/** A watch through Thryve. The demo members already have a synthetic history from Thryve. */
function WatchSource({ sleepOnly }: { sleepOnly: boolean }) {
  const { user } = useAuth()
  const demo = user?.demo ? DEMO_MEMBERS.find((m) => m.memberId === user.memberId) : undefined
  const [available, setAvailable] = useState<boolean>()
  const [session, setSession] = useState(false)
  const [widget, setWidget] = useState<string>()
  const [summary, setSummary] = useState<WearableSummary>()
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const status = await (await request('/api/thryve/', 'status', { signal: controller.signal })).json()
        if (controller.signal.aborted) return
        setAvailable(status.available === true)
        setSession(status.session === true)
        if (status.session === true) {
          const data = await (await request('/api/thryve/', 'summary', { signal: controller.signal })).json()
          if (!controller.signal.aborted) setSummary(data)
        }
      } catch {
        if (!controller.signal.aborted) setAvailable(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  async function openConnection() {
    setBusy(true)
    setMessage('')
    if (!available) {
      setMessage('The watch connection is not open on this version of Lucide yet. Your demo data stays in place.')
      setBusy(false)
      return
    }
    try {
      const data = await (
        await request('/api/thryve/', 'connect', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ allowActivityAndSleep: consent || session }),
        })
      ).json()
      setWidget(data.url)
      setSession(true)
    } catch {
      setMessage('The connection could not open. Try again in a moment.')
    } finally {
      setBusy(false)
    }
  }

  async function refresh() {
    setBusy(true)
    setMessage('')
    try {
      setSummary(await (await request('/api/thryve/', 'summary')).json())
      setWidget(undefined)
    } catch {
      setMessage('Your watch history is not ready yet. Try again in a moment.')
    } finally {
      setBusy(false)
    }
  }

  async function disconnect() {
    setBusy(true)
    setMessage('')
    try {
      await request('/api/thryve/', 'connection', { method: 'DELETE' })
      setSession(false)
      setSummary(undefined)
      setWidget(undefined)
      setConsent(false)
      setMessage('Disconnected. Thryve has queued the removal of this connection and its data.')
    } catch {
      setMessage('Thryve could not remove the connection. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const state: SourceState = available === undefined ? 'loading' : session ? 'connected' : demo ? 'demo' : 'off'
  const detail = demo && !session
    ? `A synthetic ${demo.device} history provided by Thryve, for the demo.`
    : 'Garmin, Fitbit, Samsung Health, Oura and more than 500 devices and apps, through Thryve.'

  return (
    <SourceRow
      icon={WATCH}
      hue="#7b5be6"
      name="Your watch"
      detail={detail}
      state={state}
      actionLabel={session ? 'Manage' : 'Connect'}
      open={open}
      onToggle={() => setOpen((o) => !o)}
    >
      {!session && (
        <>
          <Consent checked={consent} onChange={setConsent}>
            Let Lucide read my steps and sleep through Thryve, and show them in this browser.
          </Consent>
          <Button className="justify-self-start" disabled={!consent || busy} onClick={openConnection}>
            Choose my watch
          </Button>
        </>
      )}
      {widget && (
        <iframe title="Connect through Thryve" src={widget} referrerPolicy="no-referrer" className="h-[min(36rem,75vh)] w-full rounded-xl border border-line bg-white" />
      )}
      {session && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {!widget && <Button variant="secondary" disabled={busy} onClick={openConnection}>Add or change a watch</Button>}
          <Button variant="secondary" disabled={busy} onClick={refresh}>Refresh my history</Button>
          <Button variant="link" disabled={busy} onClick={disconnect}>Disconnect and remove my data</Button>
        </div>
      )}
      {summary && <WearableReadings data={summary} sleepOnly={sleepOnly} />}
      {message && <p role="status">{message}</p>}
    </SourceRow>
  )
}

/** Google Health: Fitbit and Pixel Watch data, through Google's own consent screen. */
function GoogleSource({ sleepOnly, returnTo }: { sleepOnly: boolean; returnTo: 'watch' | 'sleep' | 'profile' }) {
  const [status, setStatus] = useState<{ available: boolean; connected: boolean }>()
  const [data, setData] = useState<WearableSummary>()
  const [busy, setBusy] = useState(false)
  const [consent, setConsent] = useState(false)
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState(() =>
    new URLSearchParams(location.search).get('googleHealth') === 'unavailable' ? 'Google Health could not connect. Check that your Google Health account is set up.' : '',
  )

  useEffect(() => {
    const query = new URL(location.href)
    if (query.searchParams.has('googleHealth')) {
      query.searchParams.delete('googleHealth')
      history.replaceState(null, '', query)
    }
    const controller = new AbortController()
    async function load() {
      try {
        const next = await (await request('/api/google-health/', 'status', { signal: controller.signal })).json()
        if (controller.signal.aborted) return
        setStatus(next)
        if (next.connected) {
          const summary = await (await request('/api/google-health/', 'summary', { signal: controller.signal })).json()
          if (!controller.signal.aborted) setData(summary)
        }
      } catch {
        if (!controller.signal.aborted) setStatus({ available: false, connected: false })
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  async function connect() {
    if (!consent) return
    setBusy(true)
    setMessage('')
    if (!status?.available) {
      setMessage('Google Health is not open on this version of Lucide yet. Import an Apple Health export, or connect your watch.')
      setBusy(false)
      return
    }
    try {
      const { url } = await (
        await request('/api/google-health/', 'connect', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ allowActivityAndSleep: true, returnTo }),
        })
      ).json()
      const destination = new URL(url)
      if (destination.origin !== 'https://accounts.google.com') throw Error('Unexpected connection address')
      location.assign(destination)
    } catch {
      setMessage('Could not open the Google Health connection.')
      setBusy(false)
    }
  }

  async function disconnect() {
    setBusy(true)
    setMessage('')
    try {
      await request('/api/google-health/', 'connection', { method: 'DELETE' })
      setData(undefined)
      setStatus({ available: true, connected: false })
      setConsent(false)
      setMessage('Google Health disconnected.')
    } catch {
      setMessage('Could not disconnect. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const state: SourceState = !status ? 'loading' : status.connected ? 'connected' : 'off'

  return (
    <SourceRow
      icon={PULSE}
      hue="#2f9fd6"
      name="Google Health"
      detail="Your Fitbit or Pixel Watch steps and sleep."
      state={state}
      actionLabel={status?.connected ? 'Manage' : 'Connect'}
      open={open || !!message}
      onToggle={() => setOpen((o) => !o)}
    >
      {status && !status.connected && (
        <>
          <Consent checked={consent} onChange={setConsent}>
            Let Lucide read my steps and sleep for this session.
          </Consent>
          <Button className="justify-self-start" disabled={busy || !consent} onClick={connect}>
            Continue with Google
          </Button>
        </>
      )}
      {status?.connected && (
        <Button variant="link" className="justify-self-start" disabled={busy} onClick={disconnect}>
          Disconnect Google Health
        </Button>
      )}
      {data && <WearableReadings data={data} sleepOnly={sleepOnly} />}
      {message && <p role="status">{message}</p>}
    </SourceRow>
  )
}

/** An Apple Health export, read in this browser by a worker (appleHealth.ts). */
function AppleSource({ sleepOnly }: { sleepOnly: boolean }) {
  const worker = useRef<Worker | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const [data, setData] = useState<WearableSummary>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  useEffect(() => () => worker.current?.terminate(), [])

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    worker.current?.terminate()
    setData(undefined)
    setLoading(false)
    setError('')
    if (!/\.(xml|zip)$/i.test(file.name) || file.size > APPLE_EXPORT_LIMIT) {
      setError('Choose an Apple Health ZIP or XML file under 160 MB.')
      return
    }
    const pending = new Worker(new URL('../watch/appleHealth.worker.ts', import.meta.url), { type: 'module' })
    worker.current = pending
    setLoading(true)
    function finish(message?: { data?: WearableSummary; error?: string }) {
      if (worker.current !== pending) return
      pending.terminate()
      worker.current = null
      setLoading(false)
      setData(message?.data)
      setError(message?.error ?? (message?.data ? '' : 'The import could not finish.'))
    }
    pending.onmessage = (event) => finish(event.data)
    pending.onerror = () => finish()
    pending.postMessage(file)
  }

  return (
    <SourceRow
      icon={PHONE}
      hue="#e04e63"
      name="Apple Health"
      detail="An export from the Health app on your iPhone. The file stays in this browser."
      state={data ? 'imported' : 'off'}
      actionLabel={data ? 'Manage' : 'Import'}
      open={open}
      onToggle={() => setOpen((o) => !o)}
    >
      <ol className="list-decimal space-y-1 pl-5">
        <li>In Health on your iPhone, tap your profile picture.</li>
        <li>Choose Export All Health Data, then send the file to this device.</li>
      </ol>
      <input ref={picker} type="file" accept=".xml,.zip" aria-label="Import Apple Health export" onChange={chooseFile} hidden />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button disabled={loading} onClick={() => picker.current?.click()}>
          {loading ? 'Reading your export' : 'Choose the export file'}
        </Button>
        {data && (
          <Button variant="link" onClick={() => setData(undefined)}>
            Remove the imported summary
          </Button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {data && <WearableReadings data={data} sleepOnly={sleepOnly} />}
    </SourceRow>
  )
}

/** Every source, as a list. `sleepOnly` keeps to sleep readings, for the sleep check. */
export function DataSources({ sleepOnly = false, returnTo = 'profile' }: { sleepOnly?: boolean; returnTo?: 'watch' | 'sleep' | 'profile' }) {
  return (
    <ul className="border-t border-line">
      <WatchSource sleepOnly={sleepOnly} />
      <GoogleSource sleepOnly={sleepOnly} returnTo={returnTo} />
      <AppleSource sleepOnly={sleepOnly} />
    </ul>
  )
}
