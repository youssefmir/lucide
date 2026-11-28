// The Sources sheet, opened from the footer: every study, standard and data set Lucide uses.

import { useEffect } from 'react'
import { Button, Label } from '../ui'
import { SOURCE_GROUPS } from './sources'

export function SourcesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/20 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sources-title"
        className="flex max-h-[85dvh] w-full max-w-2xl flex-col rounded-t-[24px] border border-line bg-white sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line p-6">
          <div>
            <Label>Sources</Label>
            <h2 id="sources-title" className="mt-2 text-3xl font-medium tracking-[-0.04em]">
              Where every figure comes from.
            </h2>
          </div>
          <Button variant="link" onClick={onClose}>
            Close
          </Button>
        </header>
        <div className="overflow-y-auto p-6">
          {SOURCE_GROUPS.map((group) => (
            <section key={group.title} className="mb-8 last:mb-0">
              <Label className="text-ink">{group.title}</Label>
              <ul className="mt-3 flex flex-col gap-4">
                {group.sources.map((s) => (
                  <li key={s.url} className="text-[15px] leading-relaxed">
                    <p className="font-medium">{s.usedFor}</p>
                    <p className="font-light text-muted">{s.citation}</p>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm break-all text-muted underline decoration-ink/25 underline-offset-4 hover:text-ink"
                    >
                      {s.url.replace(/^https?:\/\//, '')}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
