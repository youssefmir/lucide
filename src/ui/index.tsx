// Small shared UI pieces. Screens may use them; they don't need to change them.
// The look: white page, Inter at weight 500 with tight tracking for titles, light body text,
// mono uppercase labels, hairline rules, pill-shaped controls, no shadows.

import type { AnchorHTMLAttributes, ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { MEMORY_TEST_IDS, SCREEN_IDS, useNavigation, type ScreenId } from '../navigation'
import type { LeverStatus } from '../levers'

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

/**
 * Props that make an element arrive out of a blur when it scrolls into view (see index.css).
 * `ms` delays it, to stagger the lines of a title or the rows of a list.
 */
export function reveal(ms = 0): { 'data-reveal': ''; style: CSSProperties } {
  return { 'data-reveal': '', style: { '--reveal-delay': `${ms}ms` } as CSSProperties }
}

/** A block outlined by a hairline, no fill. */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div {...reveal()} className={cx('rounded-[20px] border border-line p-6', className)}>
      {children}
    </div>
  )
}

/** A small mono uppercase label: "01 / HEARING". */
export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('font-mono text-xs tracking-wide text-quiet uppercase', className)}>{children}</span>
}

/** A mono chip with a hairline border. */
export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-line bg-pill px-3 py-1.5 font-mono text-[11px] tracking-wide uppercase">
      {children}
    </span>
  )
}

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
      <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

type Variant = 'primary' | 'secondary' | 'link'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  /** Hide the arrow square of the primary button. */
  plain?: boolean
}

function buttonClass(variant: Variant, plain: boolean | undefined, className: string | undefined): string {
  return cx(
    'group inline-flex items-center gap-3 text-base transition-colors disabled:opacity-40',
    'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink',
    variant === 'primary' && cx('h-13 rounded-xl bg-ink pr-6 text-white hover:bg-ink/85', plain ? 'pl-6' : 'pl-1'),
    variant === 'secondary' && 'h-13 rounded-full border border-line bg-pill px-6 hover:border-ink',
    variant === 'link' && 'text-muted underline decoration-ink/25 underline-offset-4 hover:text-ink hover:decoration-ink',
    className,
  )
}

/** The white square of the primary button. On a link to another site, the arrow points up and out. */
function ArrowSquare({ out }: { out?: boolean }) {
  return (
    <span className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-white text-ink">
      <span
        className={cx(
          'transition-transform duration-300 ease-out',
          out ? '-rotate-45 group-hover:translate-x-0.5 group-hover:-translate-y-0.5' : 'group-hover:translate-x-0.5',
        )}
      >
        <Arrow />
      </span>
    </span>
  )
}

/** Primary: black, with a white square holding an arrow. Secondary: a white pill with a hairline. */
export function Button({ variant = 'primary', plain, className, children, ...props }: ButtonProps) {
  return (
    <button type="button" {...props} className={buttonClass(variant, plain, className)}>
      {variant === 'primary' && !plain && <ArrowSquare />}
      {children}
    </button>
  )
}

type LinkButtonProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: Variant
  plain?: boolean
}

/** A link with the look of a Button. A link to another site opens in a new tab, so the check-up stays open. */
export function LinkButton({ variant = 'primary', plain, className, children, href, ...props }: LinkButtonProps) {
  const out = href !== undefined && /^https?:\/\//.test(href)
  return (
    <a
      href={href}
      {...(out && { target: '_blank', rel: 'noopener noreferrer' })}
      {...props}
      className={buttonClass(variant, plain, className)}
    >
      {variant === 'primary' && !plain && <ArrowSquare out={out} />}
      {children}
      {out && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  )
}

/** A numbered row: "01  Title / text", between hairlines. */
export function NumberedItem({ n, title, children }: { n: number; title: ReactNode; children?: ReactNode }) {
  return (
    <li {...reveal((n - 1) * 90)} className="grid grid-cols-[2.5rem_1fr] border-t border-line py-6 last:border-b">
      <Label className="pt-1.5">{String(n).padStart(2, '0')}</Label>
      <div>
        <p className="text-xl font-medium tracking-[-0.02em]">{title}</p>
        {children && <div className="mt-1.5 text-[15px] leading-relaxed font-light text-muted">{children}</div>}
      </div>
    </li>
  )
}

export function HeroPicture({ className, imageClassName }: { className?: string; imageClassName?: string }) {
  return (
    <picture className={className}>
      <source media="(width < 48rem)" srcSet="/images/hero-mobile.webp" />
      <img src="/images/hero.webp" alt="" width={1672} height={941} fetchPriority="high" className={imageClassName} />
    </picture>
  )
}

const titleClass = 'font-medium tracking-[-0.04em] text-balance'
const ledeClass = 'max-w-xl leading-relaxed font-light tracking-[0.02em] text-muted'

/**
 * A section of the single page. Its id is the screen id, so the navigation can scroll to it.
 * The title has an optional quiet grey line, then a black one.
 * The welcome section is the hero: a grey panel with a bigger title.
 */
export function Screen({
  id,
  quiet,
  title,
  lede,
  children,
  footer,
  visual,
}: {
  id: ScreenId
  /** The grey first line of the title. */
  quiet?: ReactNode
  title: ReactNode
  lede?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  /** The hero only: shown on the right instead of the photo. */
  visual?: ReactNode
}) {
  const index = SCREEN_IDS.indexOf(id)
  const { openTests, openMemoryChecks } = useNavigation()
  const memoryTest = (MEMORY_TEST_IDS as readonly string[]).includes(id)
  // The hero waits a little longer, so the page has time to settle on first load.
  const start = index === 0 ? 120 : 60
  const heading = (
    <>
      {quiet && (
        <span {...reveal(start)} className="block text-quiet">
          {quiet}
        </span>
      )}
      <span {...reveal(start + 120)} className="block">
        {title}
      </span>
    </>
  )

  if (index === 0) {
    return (
      <section id={id} className="relative -mx-3 overflow-hidden rounded-[24px] bg-page px-6 pt-24 sm:-mx-4 sm:px-14 md:min-h-[42rem] md:pt-36 md:pb-20">
        <div className="relative z-10 flex max-w-3xl flex-col gap-6 md:max-w-[min(48rem,58%)] md:gap-8">
          <h1 className={cx(titleClass, 'text-[clamp(2.5rem,5vw,4.5rem)] leading-[1.04]')}>{heading}</h1>
          {lede && (
            <p {...reveal(start + 260)} className={cx(ledeClass, 'text-base lg:text-lg')}>
              {lede}
            </p>
          )}
          {children}
          {footer && (
            <footer {...reveal(start + 380)} className="flex flex-wrap items-center gap-3">
              {footer}
            </footer>
          )}
        </div>
        {visual ? (
          <div className="relative -mx-6 mt-6 sm:-mx-14 md:absolute md:top-24 md:bottom-4 md:right-4 md:z-[5] md:m-0 md:w-[44%]">
            {visual}
          </div>
        ) : (
          <>
            <div aria-hidden className="hero-veil pointer-events-none absolute inset-0 z-[1] hidden md:block" />
            <HeroPicture
              className="hero-bg pointer-events-none relative -mx-6 mt-2 block h-72 select-none sm:-mx-14 sm:h-96 md:absolute md:inset-0 md:z-0 md:m-0 md:h-full"
              imageClassName="block h-full w-full object-cover object-[50%_65%] md:object-[50%_100%]"
            />
          </>
        )}
      </section>
    )
  }

  // A test page looks like an app, not like the landing page: a white sheet on the grey page, a
  // compact title, and the actions in a bar fixed to the bottom of the screen.
  return (
    <section id={id} className="mx-auto w-full max-w-5xl pt-6 pb-36 sm:pt-10">
      <div className="rounded-[28px] border border-line bg-white p-5 sm:p-10">
        <Label className="text-ink">{SECTION_LABELS[id]}</Label>
        {/* One screen per page, so its title is the page's h1. */}
        <h1 className={cx(titleClass, 'mt-4 text-[32px] leading-[1.08] sm:text-[44px]')}>{heading}</h1>
        {lede && (
          <p {...reveal(start + 260)} className={cx(ledeClass, 'mt-4 max-w-2xl text-base')}>
            {lede}
          </p>
        )}
        {/* Cards and numbered rows inside arrive on their own (see Card, NumberedItem). */}
        {children && <div className="mt-8 flex flex-col gap-4">{children}</div>}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Button variant="link" onClick={memoryTest ? openMemoryChecks : openTests}>
            {memoryTest ? '← Memory' : '← Prevention'}
          </Button>
          {footer && <div className="flex flex-wrap items-center gap-3">{footer}</div>}
        </div>
      </div>
    </section>
  )
}

const SECTION_LABELS: Record<ScreenId, string> = {
  welcome: '',
  watch: '01 / Your watch',
  'hearing-test': '02 / Your hearing',
  'hearing-simulator': '03 / Hear your future',
  vision: '04 / Your vision',
  questionnaire: '05 / The rest',
  result: 'Your summary',
  prevention: 'Prevention',
  'fall-prevention': 'Fall prevention',
  rewards: 'Rewards',
  profile: 'Profile',
}

/** The status dot of a lever. */
export function StatusDot({ status }: { status: LeverStatus }) {
  const color = { green: 'bg-lever-green', orange: 'bg-lever-orange', unknown: 'bg-lever-unknown' }[status]
  return <span aria-label={status} className={cx('inline-block size-2.5 shrink-0 rounded-full', color)} />
}
