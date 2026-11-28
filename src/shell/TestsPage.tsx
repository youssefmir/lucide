// The list of tests, between the landing page and each test page.

import { useNavigation } from '../navigation'
import { useCheckup } from '../state/CheckupContext'
import { Button, Card, Chip, Label, StatusDot, cx, reveal } from '../ui'
import { STEPS, isStepDone, progress } from './steps'

export function TestsPage() {
  const { goTo } = useNavigation()
  const { results, statuses } = useCheckup()
  const { done, total, next } = progress(results)

  return (
    <section className="pt-28 pb-8 sm:pt-36">
      <div {...reveal()} className="mb-12 flex items-center gap-4">
        <Label className="text-ink">Your check-up</Label>
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="flex flex-col gap-10 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-end">
          <h1 className="text-4xl leading-[1.08] font-medium tracking-[-0.04em] text-balance sm:text-[54px]">
            <span {...reveal(60)} className="block text-quiet">
              Five short steps.
            </span>
            <span {...reveal(180)} className="block">
              Take them in any order.
            </span>
          </h1>
          <p
            {...reveal(320)}
            className="max-w-xl text-base leading-relaxed font-light tracking-[0.02em] text-muted lg:pb-2"
          >
            Each test fills in some of your 14 levers. Your result then shows which doctor to see and what Alan covers.
          </p>
        </div>

        <ol>
          {STEPS.map((step, i) => {
            const isDone = isStepDone(step.id, results)
            return (
              <li
                key={step.id}
                {...reveal(120 + i * 80)}
                className="grid grid-cols-[2.5rem_1fr] gap-y-5 border-t border-line py-7 last:border-b sm:grid-cols-[2.5rem_1fr_auto] sm:items-center sm:gap-x-8"
              >
                <Label className="pt-1.5">{String(i + 1).padStart(2, '0')}</Label>
                <div>
                  <p className="flex items-center gap-3 text-2xl font-medium tracking-[-0.03em]">
                    {step.title}
                    {isDone && step.lever && <StatusDot status={statuses[step.lever]} />}
                  </p>
                  <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed font-light text-muted">{step.text}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Chip>{step.needs}</Chip>
                    {isDone && <Chip>Done</Chip>}
                  </div>
                </div>
                <div className="col-start-2 sm:col-start-auto">
                  <Button
                    variant={step.id === next ? 'primary' : 'secondary'}
                    plain={step.id !== next}
                    onClick={() => goTo(step.id)}
                  >
                    {isDone ? step.again : step.start}
                  </Button>
                </div>
              </li>
            )
          })}
        </ol>

        <Card className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Label>Your result</Label>
            <p className="mt-2 text-2xl font-medium tracking-[-0.03em]">
              {done} of {total} steps done
            </p>
            <p className={cx('mt-1 text-[15px] font-light text-muted')}>
              See your 14 levers and the 3 things to do first. The levers you skip stay grey.
            </p>
          </div>
          <Button variant={next ? 'secondary' : 'primary'} plain={!!next} onClick={() => goTo('result')}>
            See the result
          </Button>
        </Card>
      </div>
    </section>
  )
}
