import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type AnimationEvent, type CSSProperties, type ReactNode } from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/cn'
import './flip-clock.css'

const fills = {
  solid: 'bg-cui-primary text-cui-on-primary',
  soft: 'bg-cui-surface text-cui-fg',
} as const

/** Card sizes on the 4px scale. Radius, digit and gap grow together. */
const sizes = {
  sm: { card: 'h-12 w-8', pair: 'h-12 w-12', text: 'text-[24px]', radius: 8, gap: 'gap-1', groupGap: 'gap-2', dot: 'size-1', label: 'text-[12px]', perspective: 192 },
  md: { card: 'h-16 w-12', pair: 'h-16 w-16', text: 'text-[32px]', radius: 12, gap: 'gap-1', groupGap: 'gap-3', dot: 'size-1', label: 'text-[12px]', perspective: 256 },
  lg: { card: 'h-20 w-16', pair: 'h-20 w-24', text: 'text-[48px]', radius: 16, gap: 'gap-2', groupGap: 'gap-4', dot: 'size-2', label: 'text-[16px]', perspective: 320 },
} as const

export type FlipClockFill = keyof typeof fills
export type FlipClockSize = keyof typeof sizes

export interface FlipCardProps {
  /** What the card shows: a digit, a pair of digits, a word. When it changes, the card flips. */
  value: string
  fill?: FlipClockFill
  size?: FlipClockSize
  /** Room for two digits instead of one. */
  wide?: boolean
  /** Length of one whole flip in ms. Default 600. */
  duration?: number
  /** Called with the card as its flap lands, e.g. to play a sound from there. */
  onFlip?: (card: HTMLElement) => void
  className?: string
}

/** How far into a flip the bottom flap first hits the card, as a share of `duration`. */
const LANDS_AT = 0.75

/**
 * One split-flap card. When `value` changes, the top half folds down over the hinge
 * and the bottom half falls into place behind it, with a little bounce.
 */
export function FlipCard({ value, fill = 'solid', size = 'md', wide = false, duration = 600, onFlip, className }: FlipCardProps) {
  const reduced = useReducedMotion()
  // `prev` is what the card showed before; while it differs from `value` a flip is running.
  // `n` restarts the flaps when the value changes again mid-flip.
  const [shown, setShown] = useState({ value, prev: value, n: 0 })
  if (shown.value !== value) setShown({ value, prev: reduced ? value : shown.value, n: shown.n + 1 })
  const flipping = shown.prev !== shown.value

  // Tell the caller when the flap lands. Read through a ref so a new callback doesn't restart the wait.
  const ref = useRef<HTMLSpanElement>(null)
  const latestOnFlip = useRef(onFlip)
  latestOnFlip.current = onFlip
  useEffect(() => {
    if (shown.n === 0) return
    const timer = window.setTimeout(() => ref.current && latestOnFlip.current?.(ref.current), reduced ? 0 : duration * LANDS_AT)
    return () => window.clearTimeout(timer)
  }, [shown.n, reduced, duration])

  const s = sizes[size]
  const bg = fills[fill]
  const half = duration / 2
  const style = { '--r': `${s.radius}px`, perspective: `${s.perspective}px` } as CSSProperties

  const settle = (e: AnimationEvent) => {
    if (e.target === e.currentTarget) setShown((c) => ({ ...c, prev: c.value }))
  }

  return (
    <span
      ref={ref}
      aria-hidden
      style={style}
      className={cn('relative inline-block shrink-0 rounded-(--r)', wide ? s.pair : s.card, s.text, className)}
    >
      {/* What sits still: the new top, and the old bottom until the flap lands on it. */}
      <Half side="top" bg={bg}>
        {shown.value}
      </Half>
      <Half side="bottom" bg={bg}>
        {flipping ? shown.prev : shown.value}
      </Half>

      {flipping && (
        <>
          <Half
            key={`top-${shown.n}`}
            side="top"
            bg={bg}
            shade={`cui-flip-shade-in ${half}ms ease-in both`}
            style={{ animation: `cui-flip-fold ${half}ms cubic-bezier(0.55, 0, 0.9, 0.6) both` }}
          >
            {shown.prev}
          </Half>
          <Half
            key={`bottom-${shown.n}`}
            side="bottom"
            bg={bg}
            shade={`cui-flip-shade-out ${half}ms ${half}ms ease-out both`}
            style={{ animation: `cui-flip-unfold ${half}ms ${half}ms cubic-bezier(0.2, 0.7, 0.3, 1) both` }}
            onAnimationEnd={settle}
          >
            {shown.value}
          </Half>
        </>
      )}

      {/* The hinge: a hairline gap between the halves. */}
      <span className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-px -translate-y-1/2 bg-cui-canvas" />
    </span>
  )
}

interface HalfProps {
  side: 'top' | 'bottom'
  bg: string
  /** Animation for a darkening layer over a moving flap. */
  shade?: string
  style?: CSSProperties
  onAnimationEnd?: (e: AnimationEvent) => void
  children: ReactNode
}

/** Half a card. The text is laid out over the whole card and clipped, so both halves line up at the hinge. */
function Half({ side, bg, shade, style, onAnimationEnd, children }: HalfProps) {
  const top = side === 'top'
  return (
    <span
      style={style}
      onAnimationEnd={onAnimationEnd}
      className={cn(
        'absolute inset-x-0 block h-1/2 overflow-hidden backface-hidden',
        top ? 'top-0 origin-bottom rounded-t-(--r)' : 'bottom-0 origin-top rounded-b-(--r)',
        bg,
      )}
    >
      <span
        className={cn(
          'absolute inset-x-0 flex h-[200%] items-center justify-center font-semibold leading-none tracking-[-0.02em] tabular-nums',
          top ? 'top-0' : 'bottom-0',
        )}
      >
        {children}
      </span>
      {shade && <span className="absolute inset-0 bg-[rgb(var(--cui-shadow-rgb)/0.35)]" style={{ animation: shade }} />}
    </span>
  )
}

export interface FlipClockProps {
  /** The time to show. Leave it out and the clock follows the current time, second by second. */
  time?: Date
  /** 12-hour time with AM and PM. Default true. */
  hour12?: boolean
  /** Show seconds too. Default false. */
  seconds?: boolean
  /** IANA time zone, e.g. 'Europe/London'. Default: the viewer's own. */
  timeZone?: string
  /** One card per digit, or one per pair of digits. Default 'digits'. */
  layout?: 'digits' | 'pairs'
  fill?: FlipClockFill
  size?: FlipClockSize
  /** Length of one flip in ms. Default 600. */
  duration?: number
  /** Called with the card each time a flap lands, e.g. to play a sound from there. */
  onFlip?: (card: HTMLElement) => void
  className?: string
}

const noSubscribe = () => () => {}

/**
 * False on a server render and while hydrating it, true otherwise. The server can't know the
 * viewer's time or time zone, so until then the cards stay blank (and match the server's HTML),
 * then flip to the time, like a board powering up. A page rendered only in the browser shows it at once.
 */
function useInBrowser() {
  return useSyncExternalStore(noSubscribe, () => true, () => false)
}

/** Reads the clock, lined up to the start of each second. */
function useNow(enabled: boolean) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    if (!enabled) return
    let timer = 0
    const tick = () => {
      const d = new Date()
      setNow(d)
      timer = window.setTimeout(tick, 1000 - d.getMilliseconds())
    }
    timer = window.setTimeout(tick, 1000 - new Date().getMilliseconds())
    return () => window.clearTimeout(timer)
  }, [enabled])
  return now
}

/**
 * A split-flap clock. Each digit sits on its own card (or each pair, with `layout="pairs"`),
 * and when it changes the top half folds down over the hinge to show the next one.
 */
export function FlipClock({
  time,
  hour12 = true,
  seconds = false,
  timeZone,
  layout = 'digits',
  fill = 'solid',
  size = 'md',
  duration = 600,
  onFlip,
  className,
}: FlipClockProps) {
  const now = useNow(time === undefined)
  const inBrowser = useInBrowser()
  // A given time in a given zone reads the same everywhere; anything else waits for the browser.
  const date = inBrowser || (time !== undefined && timeZone !== undefined) ? (time ?? now) : null

  const format = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: hour12 ? 'h12' : 'h23',
        timeZone,
      }),
    [hour12, timeZone],
  )
  const parts = date ? format.formatToParts(date) : []
  // Blank cards ('  ') until there's a time to show.
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '  '
  const groups = [get('hour'), get('minute'), ...(seconds ? [get('second')] : [])].map((g) => g.padStart(2, '0'))
  const period = hour12 ? (date ? get('dayPeriod') : 'AM') : ''

  const s = sizes[size]
  const card = { fill, size, duration, onFlip }
  const spoken = date ? `${groups.join(':')}${period ? ` ${period}` : ''}` : undefined

  return (
    <time
      dateTime={date?.toISOString()}
      aria-label={spoken}
      className={cn('inline-flex select-none items-center', s.groupGap, className)}
    >
      {groups.map((group, i) => (
        <span key={i} className="contents">
          {i > 0 && <Colon dot={s.dot} />}
          <span className={cn('flex', s.gap)}>
            {layout === 'pairs' ? (
              <FlipCard value={group} wide {...card} />
            ) : (
              group.split('').map((digit, j) => <FlipCard key={j} value={digit} {...card} />)
            )}
          </span>
        </span>
      ))}
      {period && (
        // Kept in place (hidden) while the cards are blank, so nothing shifts when the time arrives.
        <span aria-hidden className={cn('font-semibold leading-none text-cui-muted', s.label, !date && 'invisible')}>
          {period}
        </span>
      )}
    </time>
  )
}

function Colon({ dot }: { dot: string }) {
  return (
    <span aria-hidden className="flex flex-col gap-2">
      <span className={cn('rounded-full bg-cui-muted', dot)} />
      <span className={cn('rounded-full bg-cui-muted', dot)} />
    </span>
  )
}
