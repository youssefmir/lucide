// Asks the server for the plan once the member reaches the result, and again only when the
// check-up has changed. Until the answer comes, and if the server can't be reached, the screen
// shows the template plan built from the same coded facts: the demo never breaks.

import { useEffect, useState } from 'react'
import { isPathwayPlan, templatePlan, type PathwayPlan, type PathwayRequest } from '../../../server/pathways'

/** Claude writes in about 6 seconds; past this, the template stays. */
const TIMEOUT_MS = 40_000
/** Wait until the member stops on the result before calling Claude. */
const SETTLE_MS = 400

/** One request per check-up, shared by every caller (and by React's double effects in development). */
const requests = new Map<string, Promise<PathwayPlan | null>>()

async function requestPlan(body: string): Promise<PathwayPlan | null> {
  try {
    const response = await fetch('/api/pathway', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) return null
    const plan: unknown = await response.json()
    return isPathwayPlan(plan) ? plan : null
  } catch {
    return null
  }
}

export interface PlanState {
  plan: PathwayPlan
  /** The member is on the result and the plan is on its way. */
  loading: boolean
}

export function usePathwayPlan(request: PathwayRequest, active: boolean): PlanState {
  const key = JSON.stringify(request)
  const [answer, setAnswer] = useState<{ key: string; plan: PathwayPlan } | null>(null)
  const answered = answer?.key === key

  useEffect(() => {
    if (!active || answered) return
    let cancelled = false
    const timer = setTimeout(() => {
      let pending = requests.get(key)
      if (!pending) {
        pending = requestPlan(key)
        requests.set(key, pending)
      }
      void pending.then((plan) => {
        // A failed request is forgotten, so the next visit tries again.
        if (!plan) requests.delete(key)
        if (!cancelled) setAnswer({ key, plan: plan ?? templatePlan(JSON.parse(key) as PathwayRequest) })
      })
    }, SETTLE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [active, answered, key])

  return {
    plan: answered ? answer.plan : templatePlan(request),
    loading: active && !answered,
  }
}
