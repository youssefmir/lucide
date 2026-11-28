import { useEffect, useState } from 'react'
import type { WearableSummary } from '../../../server/thryve'
import { Button, Card } from '../../ui'

async function wearableRequest(path: string, options?: RequestInit) {
  const response = await fetch('/api/thryve/' + path, { cache: 'no-store', ...options })
  if (!response.ok) throw new Error('Wearable request failed')
  return response
}

export function WearableCard({ sleepOnly = false }: { sleepOnly?: boolean }) {
  const [available, setAvailable] = useState(false)
  const [session, setSession] = useState(false)
  const [widget, setWidget] = useState<string>()
  const [summary, setSummary] = useState<WearableSummary>()
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const status = await (await wearableRequest('status', { signal: controller.signal })).json()
        if (controller.signal.aborted) return
        setAvailable(status.available === true)
        setSession(status.session === true)
        if (status.session === true) {
          const data = await (await wearableRequest('summary', { signal: controller.signal })).json()
          if (!controller.signal.aborted) setSummary(data)
        }
      } catch {
        if (!controller.signal.aborted) setMessage('Watch history is currently unavailable.')
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  async function openConnection() {
    setBusy(true)
    setMessage('')
    try {
      const data = await (await wearableRequest('connect', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ allowActivityAndSleep: consent || session }),
      })).json()
      setWidget(data.url)
      setSession(true)
    } catch {
      const status = await wearableRequest('status').then((response) => response.json()).catch(() => null)
      if (status?.session === true) setSession(true)
      setMessage('The connection could not open. You can continue with the check.')
    } finally {
      setBusy(false)
    }
  }

  async function refresh() {
    setBusy(true)
    setMessage('')
    try {
      setSummary(await (await wearableRequest('summary')).json())
      setWidget(undefined)
    } catch {
      setMessage('Watch history is currently unavailable.')
    } finally {
      setBusy(false)
    }
  }

  async function disconnect() {
    setBusy(true)
    setMessage('')
    try {
      await wearableRequest('connection', { method: 'DELETE' })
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

  const sleep = summary?.sleepMinutes
  const steps = summary?.steps

  return (
    <Card className="space-y-3">
      <h3 className="text-lg font-medium">Optional watch history</h3>
      {!available && <p className="text-sm text-muted">Watch connection is unavailable in this environment. You can continue with your own answers.</p>}
      {available && !session && (
        <>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input className="mt-0.5 size-5 shrink-0 accent-ink" type="checkbox" checked={consent} onChange={(e) => setConsent(e.currentTarget.checked)} />
            I want to connect a source through Thryve and let Lucide show my steps and sleep duration in this browser.
          </label>
          <Button variant="secondary" disabled={!consent || busy} onClick={openConnection}>Connect a watch</Button>
        </>
      )}
      {widget && (
        <iframe title="Connect through Thryve" src={widget} referrerPolicy="no-referrer" className="h-[min(36rem,75vh)] w-full rounded-xl border border-line bg-white" />
      )}
      {available && session && (
        <div className="flex flex-wrap gap-4">
          {!widget && <Button variant="secondary" disabled={busy} onClick={openConnection}>Manage watch connection</Button>}
          <Button variant="secondary" disabled={busy} onClick={refresh}>Refresh watch history</Button>
          <Button variant="link" disabled={busy} onClick={disconnect}>Disconnect and remove data</Button>
        </div>
      )}
      {summary && !sleep && (!steps || sleepOnly) && <p className="text-sm">No readings are available yet. Finish connecting your device and check again after it syncs.</p>}
      {steps && !sleepOnly && <p>{Math.round(steps.mean).toLocaleString('en')} steps/day · {steps.source} · {steps.days} recorded days, {steps.firstDay} to {steps.lastDay}</p>}
      {sleep && <p>{(sleep.mean / 60).toFixed(1)} h asleep/night · {sleep.source} · {sleep.days} recorded nights, {sleep.firstDay} to {sleep.lastDay}</p>}
      {message && <p role="status" className="text-sm">{message}</p>}
    </Card>
  )
}
