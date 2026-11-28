// The hidden member picker: a searchable list of the 1,000 Thryve members. It opens with a long
// press on the member card (top bar, or the watch section), and ?member=U0123 opens a member
// directly (memberUrl.ts).

import { useEffect, useMemo, useRef, useState } from 'react'
import type { MemberListItem } from '../../../server/data/watch-summary.types'
import { DEMO_MEMBERS } from '../../members'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Label, cx } from '../../ui'
import { useMembers } from './api'
import { COPY } from './copy'
import { rememberMemberInUrl } from './memberUrl'
import { filterMembers } from './picker'

export function MemberPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { memberId, setMember } = useCheckup()
  const { members, error } = useMembers(open)
  const [query, setQuery] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) {
      element.showModal()
      search.current?.focus()
    } else if (!open && element.open) element.close()
  }, [open])

  const results = useMemo(() => (members ? filterMembers(members, query) : []), [members, query])
  const demo = useMemo(
    () => (members ?? []).filter((m) => DEMO_MEMBERS.some((d) => d.memberId === m.id)),
    [members],
  )

  function pick(id: string) {
    setMember(id)
    rememberMemberInUrl(id)
    setQuery('')
    onClose()
  }

  function row(member: MemberListItem) {
    const name = DEMO_MEMBERS.find((d) => d.memberId === member.id)?.name
    const current = member.id === memberId
    return (
      <li key={member.id}>
        <button
          type="button"
          onClick={() => pick(member.id)}
          aria-current={current || undefined}
          className={cx(
            'flex min-h-12 w-full items-center gap-4 rounded-xl px-3 text-left transition-colors hover:bg-panel',
            'focus-visible:outline-2 focus-visible:outline-ink',
            current && 'bg-panel',
          )}
        >
          <span className="w-14 shrink-0 font-mono text-sm">{member.id}</span>
          <span className="flex-1 text-[15px] font-light text-muted">
            {name && <span className="mr-2 font-normal text-ink">{name}</span>}
            {COPY.member(member)}
          </span>
          {current && <Label>{COPY.picker.current}</Label>}
        </button>
      </li>
    )
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="member-picker-title"
      // A click on the backdrop lands on the dialog itself: close.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[85dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-hidden rounded-[20px] border border-line bg-white p-0 text-ink backdrop:bg-ink/20"
    >
      <div className="flex max-h-[85dvh] flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="member-picker-title" className="text-2xl font-medium tracking-[-0.03em]">
              {COPY.picker.title}
            </h2>
            <p className="mt-1 text-sm font-light text-muted">{COPY.picker.subtitle}</p>
          </div>
          <Button variant="link" onClick={onClose}>
            {COPY.picker.close}
          </Button>
        </div>

        <input
          ref={search}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={COPY.picker.search}
          aria-label={COPY.picker.search}
          className="h-12 shrink-0 rounded-xl border border-line bg-pill px-4 text-base outline-none placeholder:text-quiet focus:border-ink"
        />

        <div className="-mx-2 flex min-h-0 flex-col gap-4 overflow-y-auto px-2">
          {error && <p className="text-sm text-muted">{COPY.picker.error}</p>}
          {!members && !error && <p className="text-sm text-muted">{COPY.picker.loading}</p>}

          {members && !query.trim() && demo.length > 0 && (
            <section className="flex flex-col gap-1">
              <Label className="px-3">{COPY.picker.demo}</Label>
              <ul>{demo.map(row)}</ul>
            </section>
          )}

          {members && (
            <section className="flex flex-col gap-1">
              <Label className="px-3">
                {COPY.picker.all} · {results.length}
              </Label>
              {results.length === 0 ? (
                <p className="px-3 py-2 text-sm text-muted">{COPY.picker.none}</p>
              ) : (
                <ul>{results.map(row)}</ul>
              )}
            </section>
          )}
        </div>
      </div>
    </dialog>
  )
}
