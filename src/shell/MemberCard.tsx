// The member card in the top bar: the signed-in member, and a menu to the profile (with the data
// sources) and to sign out.
// Issue 03 adds the hidden member picker: a long press on the card, or ?member=U0123 in the URL.

import { useEffect, useRef, useState } from 'react'
import { DEMO_MEMBERS, firstName, initials } from '../members'
import { forgetMemberInUrl, useMemberFromUrl } from '../screens/watch/memberUrl'
import { MemberPicker } from '../screens/watch/MemberPicker'
import { useLongPress } from '../screens/watch/useLongPress'
import { useNavigation } from '../navigation'
import { useAuth } from '../state/AuthContext'
import { useCheckup } from '../state/CheckupContext'

export function MemberCard() {
  const { user, signOut } = useAuth()
  const { memberId } = useCheckup()
  const { goTo } = useNavigation()
  const [open, setOpen] = useState(false)
  const [picking, setPicking] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const { handlers, consumeLongPress } = useLongPress(() => {
    if (!user?.demo) return
    setOpen(false)
    setPicking(true)
  })
  useMemberFromUrl(!!user?.demo)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  if (!user) return null
  const device = user.demo ? DEMO_MEMBERS.find((m) => m.memberId === user.memberId)?.device : undefined
  // The picker can open another member's watch data than the account's own.
  const viewing = memberId !== user.memberId ? memberId : null

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        {...handlers}
        onClick={() => !consumeLongPress() && setOpen((o) => !o)}
        aria-expanded={open}
        className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-white/80 pr-1.5 pl-1.5 text-sm backdrop-blur select-none [-webkit-touch-callout:none] sm:pr-4"
      >
        <span className="grid size-8 place-items-center rounded-full bg-page text-xs font-medium">{initials(user.name)}</span>
        <span className="hidden font-medium sm:inline">{firstName(user.name)}</span>
        {viewing && <span className="font-mono text-xs text-muted">{viewing}</span>}
        {user.demo && <span className="hidden items-center gap-1.5 text-muted sm:flex">
          <span aria-hidden className="size-1.5 rounded-full bg-lever-green" />
          Demo watch data
        </span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-line bg-white p-4 text-sm">
          <p className="font-medium">{user.name}</p>
          {user.email && <p className="text-muted">{user.email}</p>}
          {user.demo && <p className="mt-3 text-muted">
            {viewing
              ? `Demo watch data for ${viewing}`
              : `${device ?? 'Watch'} history · demo member`}
          </p>}
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              goTo('profile')
            }}
            className="mt-4 flex w-full items-center justify-between rounded-xl bg-page px-3 py-2.5 text-left font-medium hover:bg-line"
          >
            Profile and data sources
            <span aria-hidden>→</span>
          </button>
          <button
            type="button"
            onClick={() => {
              forgetMemberInUrl()
              signOut()
            }}
            className="mt-3 text-muted underline decoration-ink/25 underline-offset-4 hover:text-ink"
          >
            Sign out
          </button>
        </div>
      )}
      <MemberPicker open={picking} onClose={() => setPicking(false)} />
    </div>
  )
}
