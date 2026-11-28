// The member card in the top bar. Issue 03 adds the member details and the hidden
// member picker (long press, ?member=U0123).

import { useCheckup } from '../state/CheckupContext'

export function MemberCard() {
  const { memberId } = useCheckup()
  return (
    <div className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-white/80 pr-5 pl-4 text-sm leading-tight backdrop-blur">
      <span aria-hidden className="size-1.5 rounded-full bg-lever-green" />
      <span className="font-medium">{memberId}</span>
      <span className="hidden text-muted sm:inline">· Connected to your watch via Thryve</span>
    </div>
  )
}
