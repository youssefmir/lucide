import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { WearableSummary } from '../../../server/thryve'
import { Button, Card } from '../../ui'
import { APPLE_EXPORT_LIMIT } from './appleHealth'
import { WearableCard } from './WearableCard'

export function WearableReadings({ data, sleepOnly }: { data: WearableSummary; sleepOnly: boolean }) {
  const { steps, sleepMinutes: sleep } = data
  return (
    <div className="space-y-2" aria-live="polite">
      {!sleep && (!steps || sleepOnly) && <p>No relevant readings were found in the last 28 complete days.</p>}
      {steps && !sleepOnly && <p>{Math.round(steps.mean).toLocaleString('en')} steps/day · {steps.source} · {steps.days} recorded days, {steps.firstDay} to {steps.lastDay}</p>}
      {sleep && <p>{(sleep.mean / 60).toFixed(1)} h asleep/night · {sleep.source} · {sleep.days} recorded nights, {sleep.firstDay} to {sleep.lastDay}</p>}
    </div>
  )
}

function AppleHealthCard({ sleepOnly }: { sleepOnly: boolean }) {
  const worker = useRef<Worker | null>(null)
  const [data, setData] = useState<WearableSummary>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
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
    const pending = new Worker(new URL('./appleHealth.worker.ts', import.meta.url), { type: 'module' })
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
    <Card className="space-y-3">
      <h3 className="text-lg font-medium">Apple Health export</h3>
      <p>In Health on your iPhone, open your profile and choose Export All Health Data. Select the ZIP or XML below. Your file stays in this browser.</p>
      <input type="file" accept=".xml,.zip" aria-label="Import Apple Health export" onChange={chooseFile}
        className="block w-full text-sm file:mr-3 file:rounded-full file:border file:border-line file:bg-white file:px-4 file:py-2" />
      {loading && <p role="status">Reading your export…</p>}
      {error && <p role="alert">{error}</p>}
      {data && <WearableReadings data={data} sleepOnly={sleepOnly} />}
      {data && <Button variant="link" onClick={() => setData(undefined)}>Remove imported summary</Button>}
    </Card>
  )
}

async function googleRequest(path: string, options?: RequestInit) {
  const response = await fetch('/api/google-health/' + path, { cache: 'no-store', ...options })
  if (!response.ok) throw Error('Google Health request failed')
  return response
}

function GoogleHealthCard({ sleepOnly }: { sleepOnly: boolean }) {
  const [status, setStatus] = useState<{ available: boolean; connected: boolean }>()
  const [data, setData] = useState<WearableSummary>()
  const [busy, setBusy] = useState(false)
  const [consent, setConsent] = useState(false)
  const [message, setMessage] = useState(() => new URLSearchParams(location.search).get('googleHealth') === 'unavailable'
    ? 'Google Health could not connect. Check that your Google Health account is set up.' : '')

  useEffect(() => {
    const query = new URL(location.href)
    if (query.searchParams.has('googleHealth')) {
      query.searchParams.delete('googleHealth')
      history.replaceState(null, '', query)
    }
    const controller = new AbortController()
    async function load() {
      try {
        const status = await (await googleRequest('status', { signal: controller.signal })).json()
        if (controller.signal.aborted) return
        setStatus(status)
        if (status.connected) {
          const summary = await (await googleRequest('summary', { signal: controller.signal })).json()
          if (!controller.signal.aborted) setData(summary)
        }
      } catch {
        if (!controller.signal.aborted) setMessage('Could not load Google Health history.')
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  async function connect() {
    if (!consent) return
    setBusy(true)
    setMessage('')
    try {
      const { url } = await (await googleRequest('connect', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ allowActivityAndSleep: true, returnTo: sleepOnly ? 'sleep' : 'watch' }),
      })).json()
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
      await googleRequest('connection', { method: 'DELETE' })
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

  return (
    <Card className="space-y-3">
      <h3 className="text-lg font-medium">Google Health</h3>
      <p>Connect a Google Health account with Fitbit or Pixel Watch data to review your steps and sleep.</p>
      {status?.available === false && <p className="text-sm text-muted">Google Health is unavailable in this environment. You can still import a file or keep going.</p>}
      {status?.available && !status.connected && <>
        <label className="flex min-h-10 items-start gap-3">
          <input className="mt-1 size-5 shrink-0 accent-ink" type="checkbox" checked={consent} onChange={(event) => setConsent(event.currentTarget.checked)} />
          Allow Lucide to read my steps and sleep for this session.
        </label>
        <Button variant="secondary" disabled={busy || !consent} onClick={connect}>Connect Google Health</Button>
      </>}
      {status?.connected && <Button variant="link" disabled={busy} onClick={disconnect}>Disconnect Google Health</Button>}
      {data && <WearableReadings data={data} sleepOnly={sleepOnly} />}
      {message && <p role="status">{message}</p>}
    </Card>
  )
}

export function HealthSourceCards({ sleepOnly = false }: { sleepOnly?: boolean }) {
  return (
    <>
      <AppleHealthCard sleepOnly={sleepOnly} />
      <GoogleHealthCard sleepOnly={sleepOnly} />
      <WearableCard sleepOnly={sleepOnly} />
    </>
  )
}
