// The member card in the top bar: the signed-in member, and a menu to sign out.
// Issue 03 adds the hidden member picker (long press, ?member=U0123).

import { useEffect, useRef, useState } from 'react'
import { DEMO_MEMBERS, firstName, initials } from '../members'
import { useAuth } from '../state/AuthContext'

export function MemberCard() {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  if (!user) return null
  const device = DEMO_MEMBERS.find((m) => m.memberId === user.memberId)?.device

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-white/80 pr-4 pl-1.5 text-sm backdrop-blur"
      >
        <span className="grid size-8 place-items-center rounded-full bg-page text-xs font-medium">{initials(user.name)}</span>
        <span className="font-medium">{firstName(user.name)}</span>
        <span className="hidden items-center gap-1.5 text-muted sm:flex">
          <span aria-hidden className="size-1.5 rounded-full bg-lever-green" />
          Watch connected via Thryve
        </span>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-line bg-white p-4 text-sm">
          <p className="font-medium">{user.name}</p>
          <p className="text-muted">{user.email}</p>
          <p className="mt-3 text-muted">
            {device ?? 'Your watch'} data from Thryve{user.demo ? ' · demo member' : ''}
          </p>
          <button
            type="button"
            onClick={signOut}
            className="mt-4 text-muted underline decoration-line underline-offset-4 hover:text-ink"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
