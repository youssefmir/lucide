// The member's sex and age, read from GET /api/members/:id (issue 03 serves the real data).

import { useEffect, useState } from 'react'
import type { Sex } from './iso7029'
import { FALLBACK_MEMBER, ageFromBand } from './rules'

export interface HearingProfile {
  sex: Sex
  ageBand: string
  /** The middle of the age band. */
  age: number
}

/** U0211, a man aged 50 to 59: used when the member can't be loaded. */
export const FALLBACK_PROFILE: HearingProfile = {
  ...FALLBACK_MEMBER,
  age: ageFromBand(FALLBACK_MEMBER.ageBand) ?? 55,
}

/** Reads the sex and the age band of a member. Anything unexpected gives null. */
export function parseProfile(body: unknown): HearingProfile | null {
  if (!body || typeof body !== 'object') return null
  const { sex, ageBand } = body as { sex?: unknown; ageBand?: unknown }
  if (sex !== 'male' && sex !== 'female') return null
  if (typeof ageBand !== 'string') return null
  const age = ageFromBand(ageBand)
  return age === null ? null : { sex, ageBand, age }
}

export async function fetchProfile(
  memberId: string,
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<HearingProfile> {
  try {
    const response = await fetcher(`/api/members/${encodeURIComponent(memberId)}`, { signal })
    if (!response.ok) return FALLBACK_PROFILE
    return parseProfile(await response.json()) ?? FALLBACK_PROFILE
  } catch {
    return FALLBACK_PROFILE
  }
}

/** The member's profile, the fallback until it loads. */
export function useHearingProfile(memberId: string): HearingProfile {
  const [loaded, setLoaded] = useState<{ memberId: string; profile: HearingProfile } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void fetchProfile(memberId, fetch, controller.signal).then((profile) => {
      if (!controller.signal.aborted) setLoaded({ memberId, profile })
    })
    return () => controller.abort()
  }, [memberId])

  return loaded?.memberId === memberId ? loaded.profile : FALLBACK_PROFILE
}
