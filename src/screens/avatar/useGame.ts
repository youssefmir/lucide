// The game state of the signed-in member, read-only: the zones, the log and everything derived from
// them. The avatar hub records progress; the rewards page reads it.

import { useEffect, useMemo, useState } from 'react'
import { useCheckup } from '../../state/CheckupContext'
import { achievements, level, loadLog, nextReward, points, questStreak, streak, totalXp } from './progress'
import { zoneStates } from './zones'

export const today = () => new Date().toISOString().slice(0, 10)

export function useGame() {
  const { memberId, statuses, results, preventionNotes } = useCheckup()
  const states = useMemo(() => zoneStates({ statuses, results, preventionNotes }), [statuses, results, preventionNotes])
  const [log, setLog] = useState(() => loadLog(memberId))
  useEffect(() => setLog(loadLog(memberId)), [memberId, states])
  const badges = achievements(log, states, today())
  const xp = totalXp(log)
  return {
    states,
    log,
    xp,
    level: level(xp),
    months: streak(log, today()),
    days: questStreak(log, today()),
    badges,
    points: points(badges),
    next: nextReward(badges),
  }
}
