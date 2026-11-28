// 01 / Your watch: a year of steps from the member's watch (Thryve), the `inactivity` lever, and
// sleep as a side signal. Data from GET /api/members/:id (server/routes/members.ts).

import { useEffect, useState } from 'react'
import { DEMO_MEMBERS } from '../../members'
import type { MemberDetail } from '../../../server/data/watch-summary.types'
import { useNavigation } from '../../navigation'
import { GUEST_USER } from '../../state/auth'
import { useCheckup } from '../../state/CheckupContext'
import { useAuth } from '../../state/AuthContext'
import { Button, Card, Chip, Label, NumberedItem, Screen, StatusDot, cx } from '../../ui'
import { AlanLinks, ALAN_PLAY } from '../../ui/alan'
import { SleepComparison, StepsComparison } from './AgeComparisons'
import { MemberNotFoundError, useMember } from './api'
import { sleepAxis, stepsAxis, tickLabel } from './chart'
import { COPY, formatDay, formatHours, formatInt } from './copy'
import { MemberPicker } from './MemberPicker'
import { useMemberFromUrl } from './memberUrl'
import {
  inactivityStatus,
  SLEEP_STUDY,
  shortNightPercent,
  stepsBand,
  STEPS_STUDY,
  stepsToNextDose,
} from './rules'
import { useLongPress } from './useLongPress'
import { WeeklyChart } from './WeeklyChart'
import { DataSources } from '../profile/DataSources'

export default function WatchScreen() {
  const { user } = useAuth()
  const { next } = useNavigation()
  if (user?.demo) return <DemoWatchScreen />
  return (
    <Screen id="watch" title="Your activity, if you have it." lede="Add watch history or continue with the tests you can do on your phone."
      footer={<Button onClick={() => next('watch')}>Next: ten quick questions</Button>}
    >
      {user?.memberId === GUEST_USER.memberId && <DataSources returnTo="watch" />}
      <Card className="space-y-3">
        <p>If walking is suitable for you, Alan Play offers challenges you can try at your own pace.</p>
        <AlanLinks guide={ALAN_PLAY} label="About Alan Play" />
      </Card>
    </Screen>
  )
}

function DemoWatchScreen() {
  const { next } = useNavigation()
  const { memberId, statuses, results, setStatus, setResults } = useCheckup()
  const { member, pending, error, retry } = useMember(memberId)
  const [picking, setPicking] = useState(false)
  useMemberFromUrl()

  // Record the lever and the figure behind it, once the data on screen is the check-up member's.
  const current = member?.id === memberId ? member : null
  const mean = current ? (current.steps.last90?.mean ?? null) : undefined
  useEffect(() => {
    if (mean === undefined) return
    const status = inactivityStatus(mean)
    if (statuses.inactivity !== status) setStatus('inactivity', status)
    if (mean !== null && results.dailySteps !== mean) setResults({ dailySteps: mean })
  }, [mean, statuses.inactivity, results.dailySteps, setStatus, setResults])

  return (
    <Screen
      id="watch"
      quiet={COPY.quiet}
      title={COPY.title}
      lede={COPY.lede}
      footer={<Button onClick={() => next('watch')}>{COPY.next}</Button>}
    >
      <Connection member={member} onLongPress={() => setPicking(true)} />

      {member ? (
        <div className={cx('flex flex-col gap-4 transition-opacity', pending && 'opacity-50')}>
          <Steps member={member} />
          <Sleep member={member} />
          <Numbers member={member} />
        </div>
      ) : (
        <Card className="flex min-h-64 flex-col items-start justify-center gap-4">
          {error ? (
            <>
              <p className="text-lg font-light">
                {error instanceof MemberNotFoundError ? COPY.notFound : COPY.loadError}
              </p>
              {error instanceof MemberNotFoundError ? (
                <Button variant="secondary" onClick={() => setPicking(true)}>
                  {COPY.openPicker}
                </Button>
              ) : (
                <Button variant="secondary" onClick={retry}>
                  {COPY.retry}
                </Button>
              )}
            </>
          ) : (
            <p className="text-lg font-light text-muted">{COPY.loading}</p>
          )}
        </Card>
      )}

      <p className="text-sm font-light text-quiet">{COPY.smallPrint}</p>
      <Card className="space-y-3">
        <p>Choose a walking challenge in Alan Play if walking is suitable for you.</p>
        <AlanLinks guide={ALAN_PLAY} label="About Alan Play" />
      </Card>
      <MemberPicker open={picking} onClose={() => setPicking(false)} />
    </Screen>
  )
}

/** "Connected to your watch via Thryve", with the member's profile. A long press opens the picker. */
function Connection({ member, onLongPress }: { member: MemberDetail | null; onLongPress: () => void }) {
  const { handlers } = useLongPress(onLongPress)
  const { user } = useAuth()
  // The member's name, never the raw Thryve id: a demo member's name, or the signed-in member's.
  const name = member
    ? (DEMO_MEMBERS.find((d) => d.memberId === member.id)?.name ?? (user?.memberId === member.id ? user.name : null))
    : null
  return (
    <div
      {...handlers}
      title={COPY.pickerHint}
      className="flex flex-wrap items-center gap-2 select-none [-webkit-touch-callout:none]"
    >
      <Chip>
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-1.5 rounded-full bg-lever-green" />
          {COPY.connected}
        </span>
      </Chip>
      {name && <Chip>{name}</Chip>}
      {member && <Chip>{COPY.member(member)}</Chip>}
    </div>
  )
}

function Steps({ member }: { member: MemberDetail }) {
  const last90 = member.steps.last90
  const mean = last90?.mean ?? null
  const band = stepsBand(mean)
  const axis = stepsAxis(member.weeklySteps, STEPS_STUDY.optimal.steps)

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
      <Card className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Label>{COPY.stepsLabel}</Label>
          <Chip>
            <span className="flex items-center gap-2">
              <StatusDot status={inactivityStatus(mean)} />
              {COPY.status[band]}
            </span>
          </Chip>
        </div>

        <div>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-6xl font-medium tracking-[-0.04em] sm:text-7xl">
              {mean === null ? COPY.noData : formatInt(mean)}
            </span>
            {mean !== null && <span className="text-lg font-light text-muted">{COPY.stepsUnit}</span>}
          </p>
          <p className="mt-3 text-[15px] leading-relaxed font-light text-muted">
            {last90 && COPY.stepsWindow(last90.from, last90.to)}
            {member.steps.mean !== null && ` ${COPY.stepsYear(member.steps.mean, member.year)}`}
          </p>
        </div>

        <WeeklyChart
          values={member.weeklySteps}
          weekStarts={member.weekStarts}
          year={member.year}
          axis={axis}
          area
          references={[
            { value: STEPS_STUDY.optimal.steps, label: COPY.optimalLine },
            { value: STEPS_STUDY.minimal.steps, label: COPY.minimalLine },
          ]}
          formatTick={(v) => tickLabel(v, axis.max)}
          formatValue={COPY.stepsValue}
          label={COPY.stepsChart(member.year)}
          height={240}
        />

        <p className="max-w-2xl text-sm leading-relaxed font-light text-muted">{COPY.stepsSource}</p>
      </Card>

      <div className="flex min-w-0 flex-col gap-4">
        <Card className="flex flex-col gap-5">
          <Label>{COPY.todoLabel}</Label>
          <ol>
            {COPY.todo(band, stepsToNextDose(mean)).map((step, i) => (
              <NumberedItem key={step.title} n={i + 1} title={step.title}>
                {step.text || undefined}
              </NumberedItem>
            ))}
          </ol>
          <p className="text-[15px] leading-relaxed font-light">{COPY.noDoctor}</p>
          <p className="text-sm leading-relaxed font-light text-muted">{COPY.leverShare}</p>
        </Card>
        {mean !== null && <StepsComparison steps={mean} />}
      </div>
    </div>
  )
}

function Sleep({ member }: { member: MemberDetail }) {
  const { meanMinutes } = member.sleep
  const share = shortNightPercent(member.sleep)
  const hours = member.weeklySleep.map((minutes) => (minutes === null ? null : minutes / 60))
  const axis = sleepAxis(hours)

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
      <Card className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Label>{COPY.sleepLabel}</Label>
          <Chip>{COPY.sleepTag}</Chip>
        </div>

        {meanMinutes === null ? (
          <p className="text-lg font-light text-muted">{COPY.noSleep}</p>
        ) : (
          <>
            <div>
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-5xl font-medium tracking-[-0.04em]">{formatHours(meanMinutes)}</span>
                <span className="text-lg font-light text-muted">{COPY.sleepUnit}</span>
              </p>
              {share !== null && (
                <p className="mt-3 text-[15px] leading-relaxed font-light text-muted">{COPY.shortNights(share)}</p>
              )}
            </div>
            <WeeklyChart
              values={hours}
              weekStarts={member.weekStarts}
              year={member.year}
              axis={axis}
              tone="muted"
              references={[{ value: SLEEP_STUDY.shortSleepHours, label: COPY.sleepLine }]}
              formatTick={(h) => `${h} h`}
              formatValue={(h) => COPY.sleepValue(h * 60)}
              label={COPY.sleepChart(member.year)}
              height={170}
            />
          </>
        )}

        <p className="max-w-2xl text-sm leading-relaxed font-light text-muted">{COPY.sleepSource}</p>
      </Card>
      {meanMinutes !== null && <SleepComparison minutes={meanMinutes} />}
    </div>
  )
}

/** The table view of both charts: every week, in numbers. */
function Numbers({ member }: { member: MemberDetail }) {
  return (
    <details className="group rounded-[20px] border border-line px-6 py-4">
      <summary className="cursor-pointer list-none py-1 font-mono text-xs tracking-wide text-quiet uppercase select-none hover:text-ink [&::-webkit-details-marker]:hidden">
        {COPY.showNumbers}
      </summary>
      <div className="mt-4 max-h-96 overflow-y-auto">
        <table className="w-full max-w-xl text-left text-sm font-light tabular-nums">
          <thead className="sticky top-0 bg-white font-mono text-[11px] tracking-wide text-quiet uppercase">
            <tr>
              <th className="py-2 font-normal">{COPY.tableWeek}</th>
              <th className="py-2 text-right font-normal">{COPY.tableSteps}</th>
              <th className="py-2 text-right font-normal">{COPY.tableSleep}</th>
            </tr>
          </thead>
          <tbody>
            {member.weekStarts.map((monday, i) => {
              const steps = member.weeklySteps[i]
              const sleep = member.weeklySleep[i]
              return (
                <tr key={monday} className="border-t border-line">
                  <td className="py-1.5">{formatDay(monday, !monday.startsWith(String(member.year)))}</td>
                  <td className="py-1.5 text-right">{steps === null ? COPY.noData : formatInt(steps)}</td>
                  <td className="py-1.5 text-right">
                    {sleep === null ? COPY.noData : `${formatHours(sleep)} h`}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </details>
  )
}
