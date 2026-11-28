// The vision result: the estimated acuity in tenths, the `vision` lever, and the next step with what
// Alan covers. Figures come from docs/FACTS.md, Alan services from docs/ALAN.md.

import type { LeverStatus } from '../../levers'
import { Button, Chip, Label, NumberedItem, StatusDot } from '../../ui'
import { acuityLabel } from './acuity'

// Public Alan pages, as listed in docs/ALAN.md (section Vision).
const ALAN_SHOP_URL = 'https://alan.com/fr-fr/assurance-sante/pourquoi-alan/app-sante'
const PARTNER_OPTICIANS_URL = 'https://alan.com/fr-fr/assurance-sante/pourquoi-alan/opticien-partenaire'

export function VisionResult({
  logMAR,
  status,
  onRetake,
}: {
  logMAR: number
  status: LeverStatus
  onRetake: () => void
}) {
  const orange = status === 'orange'
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Label>Estimated distance acuity, both eyes</Label>
        <p className="text-6xl font-medium tracking-[-0.04em] tabular-nums">{acuityLabel(logMAR)}</p>
        <div>
          <Chip>
            <StatusDot status={status} />
            <span className="ml-2">{orange ? 'Vision: act on it' : 'Vision: fine'}</span>
          </Chip>
        </div>
        {/* WHO, World report on vision 2019 (docs/FACTS.md, section 8a). */}
        <p className="text-lg leading-relaxed font-light text-muted">
          {orange
            ? 'Below 5/10, the WHO speaks of visual impairment. An eye exam is the next step.'
            : 'You read 5/10 or better. The WHO speaks of visual impairment below 5/10.'}
        </p>
      </div>

      <ol>
        <NumberedItem
          n={1}
          title={orange ? 'Book an eye exam with an ophthalmologist.' : 'If your sight changes, book an eye exam.'}
        >
          Alan Map shows the ophthalmologist&apos;s fees and estimates your reimbursement before you go. Mo follows up
          with you after the exam.
        </NumberedItem>
        <NumberedItem n={2} title="Your glasses are €0 at Alan Shop.">
          Alan contracts include the 100&nbsp;% Santé baskets (France&apos;s zero out-of-pocket scheme), so class A
          glasses cost you nothing. You can renew them every 2 years. Alan Shop has more than 100 frames in the app,
          most of them €0 with lenses. You need a valid prescription.
        </NumberedItem>
      </ol>

      <div className="flex flex-col gap-3">
        <a
          href={ALAN_SHOP_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-13 items-center gap-3 self-start rounded-xl bg-ink pr-6 pl-1 text-base text-white transition-colors hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          <span className="grid size-11 place-items-center rounded-[10px] bg-white text-ink">
            <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
              <path
                d="M3 8h9M8.5 4.5 12 8l-3.5 3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          Shop €0 glasses at Alan Shop
        </a>
        <p className="text-[15px] leading-relaxed font-light text-muted">
          Prefer to try frames on?{' '}
          <a
            href={PARTNER_OPTICIANS_URL}
            target="_blank"
            rel="noreferrer"
            className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
          >
            Alan&apos;s partner opticians
          </a>{' '}
          (Krys, Optic 2000, Lissac and others) give 15&nbsp;% off class B frames and up to 20&nbsp;% off lenses.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <span className="text-sm font-light text-muted">
          An orientation test, not a diagnosis: a screen sized with a bank card gives an estimate. The eye exam
          measures your sight.
        </span>
        <Button variant="link" onClick={onRetake}>
          Retake the test
        </Button>
      </div>
    </div>
  )
}
