// "Ask Claude what to change": a second look at the photo by Claude, on top of the in-browser
// photo checker. The photo leaves the browser only on this tap, resized to 1,024 px at most.
// The server (server/routes/roomCheck.ts) keeps nothing and checks Claude's answer.

import { useEffect, useState } from 'react'
import { Button, Label } from '../../ui'
import { HAZARD_GUIDANCE, type Room } from './hazards'

type HazardType = keyof typeof HAZARD_GUIDANCE

interface Suggestion {
  type: HazardType
  seen: boolean
  change: string
}

interface Result {
  summary: string
  suggestions: Suggestion[]
}

const MAX_SIDE = 1024

/** The photo as a JPEG of 1,024 px at most, in base64, ready for the API. */
export async function photoForClaude(photo: Blob): Promise<string> {
  const bitmap = await createImageBitmap(photo)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  if (!blob) throw new Error('Could not prepare the photo')
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

/** Whether the server has Claude configured. Hides the button otherwise. */
function useClaudeAvailable() {
  const [available, setAvailable] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/room-check', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { available: false }))
      .then((body: { available?: boolean }) => setAvailable(body.available === true))
      .catch(() => {})
    return () => controller.abort()
  }, [])
  return available
}

export function ClaudeCheck({
  getPhoto,
  photoKey,
  room,
  detected,
  confirmed,
  onConfirm,
}: {
  /** The photo on screen: the member's, or the example. */
  getPhoto: () => Promise<Blob>
  /** Changes when the photo changes, to clear an old answer. */
  photoKey: string
  room: Room
  detected: HazardType[]
  confirmed: ReadonlySet<HazardType>
  onConfirm: (types: HazardType[]) => void
}) {
  const available = useClaudeAvailable()
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle')
  const [result, setResult] = useState<Result>()
  const [error, setError] = useState('')

  useEffect(() => {
    setState('idle')
    setResult(undefined)
  }, [photoKey, room])

  if (!available) return null

  async function ask() {
    setState('busy')
    setError('')
    try {
      const image = await photoForClaude(await getPhoto())
      const response = await fetch('/api/room-check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ image, mediaType: 'image/jpeg', room, detected }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : 'Claude could not check this photo.')
      setResult(body as Result)
      setState('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Claude could not check this photo.')
      setState('failed')
    }
  }

  const seen = result?.suggestions.filter((s) => s.seen) ?? []
  const notSeen = result?.suggestions.filter((s) => !s.seen) ?? []
  const toAdd = seen.map((s) => s.type).filter((type) => !confirmed.has(type))

  return (
    <section className="flex flex-col gap-3 border-t border-line pt-5" aria-live="polite">
      <Label className="text-ink">Second look by Claude</Label>
      {state !== 'done' && (
        <>
          <div>
            <Button variant="secondary" disabled={state === 'busy'} onClick={() => void ask()}>
              {state === 'busy' ? 'Claude is looking…' : 'Ask Claude what to change'}
            </Button>
          </div>
          <p className="text-sm font-light text-muted">This sends the photo to Claude once. Lucide doesn't keep it.</p>
          {state === 'failed' && <p role="alert" className="text-sm">{error}</p>}
        </>
      )}
      {state === 'done' && result && (
        <>
          <p className="text-lg font-medium tracking-[-0.02em]">{result.summary}</p>
          {seen.length > 0 && (
            <ul className="flex flex-col gap-2 text-[15px]">
              {seen.map((s) => (
                <li key={s.type} className="flex gap-3">
                  <span aria-hidden="true" className="mt-[0.6em] size-1 shrink-0 rounded-full bg-ink" />
                  <span>
                    <span className="font-medium">{HAZARD_GUIDANCE[s.type].label}.</span> {s.change}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {notSeen.length > 0 && (
            <p className="text-sm font-light text-muted">
              Claude doesn't see this in the path: {notSeen.map((s) => HAZARD_GUIDANCE[s.type].label.toLowerCase()).join(', ')}.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {toAdd.length > 0 && (
              <Button variant="secondary" onClick={() => onConfirm(toAdd)}>
                Add to my checklist
              </Button>
            )}
            <Button variant="link" onClick={() => void ask()}>
              Ask again
            </Button>
          </div>
          <p className="text-sm font-light text-muted">Suggestions from Claude. Check them against what you see.</p>
        </>
      )}
    </section>
  )
}
