import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { ThemeScope } from '@/hooks/use-theme'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/cn'
import { pop } from '@/lib/motion'
import { isThemeId, modeOf, type ThemeId } from '@/lib/themes'
import { playWhirr } from '@/sounds/whirr/whirr'
import { code128 } from './code128'

export interface ReceiptItem {
  name: ReactNode
  /** One line under the name, e.g. Annual subscription. */
  description?: ReactNode
  amount: ReactNode
}

export interface ReceiptRow {
  label: ReactNode
  value: ReactNode
}

export interface ReceiptPrinterProps extends Omit<ComponentProps<'div'>, 'title' | 'children'> {
  /** What was bought, on the printer's screen, e.g. Pro plan. */
  title: ReactNode
  /** One line under the title. */
  description?: ReactNode
  /** The amount paid, on the screen and at the bottom of the receipt. */
  total: ReactNode
  /** The label over the total on the screen. Default Total. */
  totalLabel?: ReactNode
  /** The label beside the total on the receipt. Default Total paid. */
  paidLabel?: ReactNode
  /** On the screen once the receipt is out, with a check. Default Order complete. */
  status?: ReactNode
  /** On the screen while the receipt prints. Default Printing receipt. */
  printingStatus?: ReactNode
  /** Your mark, at the top of the receipt and on the printer. Fills a rounded square. */
  logo?: ReactNode
  /** Something to press on the printer, e.g. a Rim Button. */
  action?: ReactNode
  /** The lines on the receipt. Default: one line with the title, description and total. */
  items?: ReceiptItem[]
  /** Rows between the items and the total, e.g. Subtotal and Tax. */
  summary?: ReceiptRow[]
  /** Rows under the total, e.g. the order number, card and date. */
  details?: ReceiptRow[]
  /** Text for a Code 128 barcode at the bottom, printed under it too, e.g. an order number. */
  barcode?: string
  /** How long the paper takes to come out, in ms. Default 2400. */
  duration?: number
  /** The receipt is all the way out. */
  onPrinted?: () => void
  /** Plays the Whirr sound from the slot as the paper feeds, once per push. Default true; pass false to keep it silent. */
  sound?: boolean
}

type Phase = 'waiting' | 'printing' | 'done'

/**
 * A receipt printer: a screen with the total and the order's status, and a slot along its top that
 * the receipt feeds up out of, a line at a time, once the printer is on screen. The printer takes a
 * dark theme and the paper a light one, so it reads as a printer and a receipt on any page.
 * To print again, remount it with a new `key`.
 */
export function ReceiptPrinter({
  title,
  description,
  total,
  totalLabel = 'Total',
  paidLabel = 'Total paid',
  status = 'Order complete',
  printingStatus = 'Printing receipt',
  logo,
  action,
  items,
  summary = [],
  details = [],
  barcode,
  duration = 2400,
  onPrinted,
  sound = true,
  className,
  ...props
}: ReceiptPrinterProps) {
  const root = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const ring = useRef<SVGCircleElement>(null)
  const check = useRef<SVGSVGElement>(null)
  const reduced = useReducedMotion()
  const [phase, setPhase] = useState<Phase>('waiting')
  const printed = useRef(onPrinted)
  printed.current = onPrinted

  // The printer is dark and the paper light: each takes the theme around it when that already fits.
  const around = useThemeAround(root)
  const dark = modeOf(around) === 'dark'
  const deviceTheme: ThemeId = dark ? around : 'dark'
  const paperTheme: ThemeId = dark ? 'light' : around

  // Starts printing once the printer is on screen, so the paper is seen coming out.
  useEffect(() => {
    const el = root.current
    if (!el || phase !== 'waiting') return
    if (typeof IntersectionObserver === 'undefined') return setPhase('printing')
    const io = new IntersectionObserver(([entry]) => entry?.isIntersecting && setPhase('printing'), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [phase])

  // Feeds the paper up out of the slot, fills the ring on the screen as it goes, and whirrs with each push.
  useEffect(() => {
    if (phase !== 'printing') return
    const p = paper.current
    if (!p || reduced) return setPhase('done')
    const feed = p.animate(feedFrames(), { duration, easing: 'linear', fill: 'both' })
    const fill = ring.current?.animate([{ strokeDashoffset: RING }, { strokeDashoffset: 0 }], { duration, easing: 'linear', fill: 'both' })
    feed.finished.then(() => setPhase('done')).catch(() => {})
    // Only once the page has had a click or key press: before that the browser keeps audio locked.
    const audible = sound && (typeof navigator === 'undefined' || navigator.userActivation?.hasBeenActive !== false)
    const whirrs = audible
      ? PUSHES.map(({ start, end }) =>
          window.setTimeout(() => playWhirr({ duration: ((end - start) * duration) / 1000 }, slot.current ?? undefined), start * duration),
        )
      : []
    return () => {
      feed.cancel()
      fill?.cancel()
      whirrs.forEach((t) => window.clearTimeout(t))
    }
  }, [phase, duration, reduced, sound])

  useEffect(() => {
    if (phase !== 'done') return
    pop(check.current, 0.5)
    printed.current?.()
  }, [phase])

  const lines = items ?? [{ name: title, description, amount: total }]

  return (
    <div ref={root} className={cn('flex w-96 max-w-full flex-col', className)} {...props}>
      {/* The receipt. Clipped at the slot's middle, so it comes out of it, and casts its shadow everywhere else.
          A real clip, not a clip-path: the paper waiting in the slot then adds no height to the page or a parent.
          The 32px above is room for the shadow; it lets clicks through to whatever is under it. */}
      <div className="pointer-events-none relative z-10 mx-8 -mt-8 -mb-4 overflow-x-visible overflow-y-clip pt-8">
        <div
          ref={paper}
          className="pointer-events-auto drop-shadow-[0_8px_16px_rgb(0_0_0/0.12)]"
          style={phase === 'done' ? undefined : { transform: 'translateY(100%)' }}
        >
          <ThemeScope theme={paperTheme} className="relative bg-cui-raised px-6 pt-8 pb-12 text-[12px] leading-4" style={TORN_TOP}>
            <section aria-label="Receipt">
              {logo && <div className="mx-auto mb-6 size-12 overflow-hidden rounded-xl">{logo}</div>}

              <Part first={!logo}>
                <ul className="grid gap-3">
                  {lines.map((item, i) => (
                    <li key={i} className="grid grid-cols-[1fr_auto] gap-x-4">
                      <span className="font-semibold tracking-[0.04em] uppercase">{item.name}</span>
                      <span className="font-semibold tabular-nums">{item.amount}</span>
                      {item.description && <span className="mt-1 text-cui-muted">{item.description}</span>}
                    </li>
                  ))}
                </ul>
              </Part>

              <Part>
                {summary.length > 0 && (
                  <dl className="mb-3 grid gap-1">
                    {summary.map((row, i) => (
                      <div key={i} className="flex justify-between gap-4 text-cui-muted">
                        <dt>{row.label}</dt>
                        <dd className="tabular-nums">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <p className="flex items-center justify-between gap-4">
                  <span className="font-bold tracking-[0.04em] uppercase">{paidLabel}</span>
                  <span className="text-[16px] leading-6 font-bold tabular-nums">{total}</span>
                </p>
              </Part>

              {details.length > 0 && (
                <Part>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
                    {details.map((row, i) => (
                      <div key={i} className="contents">
                        <dt className="text-cui-muted">{row.label}</dt>
                        <dd className="tabular-nums">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Part>
              )}

              {barcode && <Barcode text={barcode} />}
            </section>
            {/* The end still in the slot, in its shadow. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-linear-to-b from-transparent to-black/12" />
          </ThemeScope>
        </div>
      </div>

      {/* The printer. */}
      <ThemeScope
        theme={deviceTheme}
        className="relative rounded-cui-card bg-linear-to-b from-cui-selected to-cui-raised p-3 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_0_0_1px_rgb(0_0_0/0.48),0_24px_48px_-16px_rgb(0_0_0/0.4)]"
      >
        <div ref={slot} aria-hidden="true" className="h-2 rounded-full bg-black shadow-[inset_0_1px_2px_rgb(0_0_0/0.8),0_1px_0_rgb(255_255_255/0.08)]" />

        <div className="mt-3 rounded-[calc(var(--cui-card-radius)-12px)] bg-cui-surface p-4 shadow-[inset_0_1px_2px_rgb(0_0_0/0.4),0_1px_0_rgb(255_255_255/0.04)]">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-[16px] leading-6 font-bold">{title}</p>
              {description && <p className="truncate text-[14px] leading-5 text-cui-muted">{description}</p>}
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[14px] leading-5 text-cui-muted">{totalLabel}</p>
              <p className="text-[24px] leading-8 font-bold tracking-[-0.02em] tabular-nums">{total}</p>
            </div>
          </div>
          <p aria-live="polite" className="mt-4 flex items-center gap-2 text-[14px] leading-5 font-medium text-cui-fg-2">
            {phase === 'done' ? <Check ref={check} /> : <Ring ref={ring} />}
            <span key={phase === 'done' ? 'done' : 'printing'} className={cn(phase === 'done' && !reduced && 'animate-cui-fade-up')}>
              {phase === 'done' ? status : printingStatus}
            </span>
          </p>
        </div>

        {(logo || action) && (
          <div className="mt-3 flex items-center justify-between gap-4">
            {logo ? (
              // Pressed into the case, so quieter than the one on the paper.
              <div className="size-8 shrink-0 overflow-hidden rounded-[calc(var(--cui-card-radius)-12px)] opacity-40">{logo}</div>
            ) : (
              <span />
            )}
            {action}
          </div>
        )}
      </ThemeScope>
    </div>
  )
}

/** A stretch of the receipt, with a dashed rule above it (unless it's the first thing on it). */
function Part({ first = false, children }: { first?: boolean; children: ReactNode }) {
  return <div className={cn('py-4', first ? 'pt-0' : 'border-t border-dashed border-cui-line-strong')}>{children}</div>
}

/** The barcode, two pixels a module, with its text under it. */
function Barcode({ text }: { text: string }) {
  const { bars, width } = useMemo(() => code128(text), [text])
  const d = bars.map(([x, w]) => `M${x} 0h${w}v1h-${w}Z`).join('')
  return (
    <figure className="mt-2 flex flex-col items-center gap-2">
      <svg aria-hidden="true" viewBox={`0 0 ${width} 1`} preserveAspectRatio="none" shapeRendering="crispEdges" className="h-12 max-w-full fill-cui-fg" style={{ width: width * 2 }}>
        <path d={d} />
      </svg>
      <figcaption className="tracking-[0.16em] text-cui-muted uppercase">{text}</figcaption>
    </figure>
  )
}

/** Circumference of the progress ring (r = 7). */
const RING = 2 * Math.PI * 7

/** Fills as the paper comes out. */
function Ring({ ref }: { ref: RefObject<SVGCircleElement | null> }) {
  return (
    <svg viewBox="0 0 16 16" width={16} height={16} aria-hidden="true" className="shrink-0 -rotate-90">
      <circle cx={8} cy={8} r={7} fill="none" strokeWidth={2} className="stroke-cui-line-strong" />
      <circle ref={ref} cx={8} cy={8} r={7} fill="none" strokeWidth={2} strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING} className="stroke-cui-fg" />
    </svg>
  )
}

/** A filled circle with the check cut out of it. */
function Check({ ref }: { ref: RefObject<SVGSVGElement | null> }) {
  return (
    <svg ref={ref} viewBox="0 0 16 16" width={16} height={16} aria-hidden="true" className="shrink-0">
      <circle cx={8} cy={8} r={8} className="fill-cui-success" />
      <path d="m4.75 8.25 2.25 2.25 4.25-4.5" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="stroke-cui-surface" />
    </svg>
  )
}

/** Teeth along the top edge, where the last receipt was torn off: 16px wide, 8px tall. */
const TORN_TOP: CSSProperties = {
  mask: 'conic-gradient(from 135deg at 50% 0, #000 90deg, #0000 0) 0 0 / 16px 8px repeat-x, linear-gradient(#000 0 0) 0 8px / 100% calc(100% - 8px) no-repeat',
}

/**
 * The feed: six pushes, each moving the paper a sixth of the way and then waiting a beat, the way a
 * thermal printer prints a few lines at a time. Start and end of each, as shares of the whole print.
 */
const PUSH_COUNT = 6
const PUSHES = Array.from({ length: PUSH_COUNT }, (_, i) => ({
  start: i / PUSH_COUNT,
  end: i === PUSH_COUNT - 1 ? 1 : (i + 0.8) / PUSH_COUNT,
}))

/** The paper's movement for the feed: up out of the slot, push by push. */
function feedFrames(): Keyframe[] {
  return PUSHES.flatMap(({ start, end }, i) => [
    { offset: start, transform: `translateY(${100 * (1 - i / PUSHES.length)}%)`, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' },
    { offset: end, transform: `translateY(${100 * (1 - (i + 1) / PUSHES.length)}%)` },
  ])
}

/** The theme around an element: the nearest data-cui-theme above it, else the page's. Follows it as it changes. */
function useThemeAround(ref: RefObject<HTMLElement | null>) {
  const [theme, setTheme] = useState<ThemeId>('light')
  useLayoutEffect(() => {
    const scope = ref.current?.parentElement?.closest<HTMLElement>('[data-cui-theme]') ?? document.documentElement
    const read = () => {
      const id = scope.dataset.cuiTheme
      setTheme(isThemeId(id) ? id : 'light')
    }
    read()
    const mo = new MutationObserver(read)
    mo.observe(scope, { attributes: true, attributeFilter: ['data-cui-theme'] })
    return () => mo.disconnect()
  }, [ref])
  return theme
}
