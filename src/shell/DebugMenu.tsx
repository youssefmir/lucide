// Hidden debug menu: jump to any screen, or reset the check-up.
// Opens with ?debug in the URL, with 5 quick taps on the "Lucide" wordmark, or with Shift+D.

import { useEffect } from 'react'
import { SCREEN_IDS, useNavigation } from '../navigation'
import { SCREENS } from '../screens'
import { useCheckup } from '../state/CheckupContext'
import { Button, StatusDot, cx } from '../ui'

export function DebugMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { screen, goTo } = useNavigation()
  const { memberId, statuses, reset } = useCheckup()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/20 lg:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Debug menu"
        className="w-full max-w-md rounded-t-[20px] border border-line bg-white p-5 lg:rounded-[20px]"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-sm font-semibold text-muted uppercase">Debug · member {memberId}</p>
        <nav className="mt-3 grid grid-cols-2 gap-2">
          {SCREEN_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                goTo(id)
                onClose()
              }}
              className={cx(
                'rounded-md border border-line px-3 py-2 text-left font-medium',
                id === screen ? 'bg-ink text-white' : 'hover:border-ink',
              )}
            >
              {SCREENS[id].label}
            </button>
          ))}
        </nav>
        <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Lever statuses">
          {Object.entries(statuses).map(([id, status]) => (
            <span key={id} className="flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs">
              <StatusDot status={status} /> {id}
            </span>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={reset}>
            Reset check-up
          </Button>
          <Button variant="link" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}
