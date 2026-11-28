// The member's profile, opened from the card in the top bar: who is signed in, the data sources that
// feed Lucide (a watch through Thryve, Google Health, an Apple Health export), and the check-up kept
// in this browser.

import { useState } from 'react'
import { DEMO_MEMBERS, initials } from '../../members'
import { useNavigation } from '../../navigation'
import { forgetMemberInUrl } from '../watch/memberUrl'
import { useAuth } from '../../state/AuthContext'
import { useCheckup } from '../../state/CheckupContext'
import { Button } from '../../ui'
import { DataSources } from './DataSources'

export default function ProfileScreen() {
  const { user, signOut } = useAuth()
  const { reset } = useCheckup()
  const { openTests } = useNavigation()
  const [confirming, setConfirming] = useState(false)
  if (!user) return null
  const demo = user.demo ? DEMO_MEMBERS.find((m) => m.memberId === user.memberId) : undefined

  return (
    <section className="mx-auto w-full max-w-4xl pt-6 pb-24 sm:pt-10">
      <Button variant="link" onClick={openTests}>
        ← Prevention
      </Button>
      <div className="mt-6 flex items-center gap-5">
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white text-xl font-medium sm:size-20 sm:text-2xl">
          {initials(user.name)}
        </span>
        <div className="min-w-0">
          <h1 className="text-[32px] leading-[1.08] font-medium tracking-[-0.04em] sm:text-[44px]">{user.name}</h1>
          <p className="mt-1 text-muted">
            {user.email}
            {demo && `${user.email ? ' · ' : ''}Demo member, ${demo.ageBand.replace('-', ' to ')}`}
          </p>
        </div>
      </div>

      <h2 className="mt-14 text-2xl font-medium tracking-[-0.03em] sm:text-[28px]">Your data sources</h2>
      <p className="mt-2 max-w-2xl text-lg text-muted">
        Connect a watch or your phone. Your steps and sleep then set today's quest, show when a habit shifts, and go into your summary. You can disconnect at any time.
      </p>
      <div className="mt-6">
        <DataSources />
      </div>

      <h2 className="mt-14 text-2xl font-medium tracking-[-0.03em] sm:text-[28px]">Your check-up</h2>
      <p className="mt-2 max-w-2xl text-lg text-muted">Your answers and results stay in this browser.</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        {confirming ? (
          <>
            <Button
              variant="secondary"
              onClick={() => {
                reset()
                setConfirming(false)
                openTests()
              }}
            >
              Yes, start again
            </Button>
            <Button variant="link" onClick={() => setConfirming(false)}>
              Keep my results
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={() => setConfirming(true)}>
            Start my check-up again
          </Button>
        )}
        <Button
          variant="link"
          onClick={() => {
            forgetMemberInUrl()
            signOut()
          }}
        >
          Sign out
        </Button>
      </div>
    </section>
  )
}
