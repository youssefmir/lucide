// The member's sex and age for the age comparisons: the age typed before the beep test, or the
// middle of the member's age band (src/screens/hearing-simulator/profile.ts). A guest has no age
// band: until they type their age for the beep test, `known` is false and no comparison shows.

import type { Sex } from '../screens/hearing-simulator/iso7029'
import { useHearingProfile } from '../screens/hearing-simulator/profile'
import { useAuth } from './AuthContext'
import { GUEST_USER } from './auth'
import { useCheckup } from './CheckupContext'

export function useMemberAgeSex(): { sex: Sex; age: number; known: boolean } {
  const { user } = useAuth()
  const { memberId, results } = useCheckup()
  const profile = useHearingProfile(memberId)
  const guest = !user || user.memberId === GUEST_USER.memberId
  return {
    sex: profile.sex,
    age: results.toneAge ?? profile.age,
    known: results.toneAge !== undefined || !guest,
  }
}
