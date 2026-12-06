import { useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import { ThemeScope } from '@/hooks/use-theme'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/cn'

export interface TicketDetail {
  /** Small caps label, e.g. Date. */
  label: ReactNode
  /** The value under it, e.g. 27.09. */
  value: ReactNode
}

export interface TicketProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** Top left of the ticket, e.g. Night 03. */
  series?: ReactNode
  /** Top right of the ticket, e.g. Live · Online. */
  venue?: ReactNode
  /** The event's name, set big. */
  title: ReactNode
  /** A line or two under the title. */
  description?: ReactNode
  /** Label and value pairs under the description, three to a row, e.g. Date, Time and Seat. */
  details?: TicketDetail[]
  /** How many it admits, on the stub. Default One. */
  admit?: ReactNode
  /** The ticket's reference, printed under its barcode on the stub. Also draws the bars, the same ones every time. */
  reference?: string
  /**
   * horizontal: the stub beside the body, stacking under it on its own when there's no room (default).
   * vertical: the stub under the body, always.
   */
  orientation?: 'horizontal' | 'vertical'
  /** How far either half has to be pulled before it tears off, in px. Default 96. */
  threshold?: number
  /** Called once, when the halves come apart, with the half that was pulled. */
  onTear?: (half: TicketHalf) => void
}

export type TicketHalf = 'body' | 'stub'

/** Where a half sits when nobody's holding it: moved `offset` px away from the other half, turned `lean` degrees open. */
interface Rest {
  offset: number
  lean: number
}

interface Drag {
  half: TicketHalf
  id: number
  x: number
  y: number
  /** Where along the pull the half came loose: the tear itself, or 0 for a half that was already loose. Null while it's still attached. */
  looseAt: number | null
  /** Its place at that moment. */
  from: Rest
}

/** How deep the V notches at either end of the perforation cut in, from each half. */
const NOTCH = 12
/** How deep the torn edge's teeth go. */
const TOOTH = 4
/** How far the held half leans open as it reaches the threshold, in degrees. */
const LEAN = 6
/** Below this width a horizontal ticket puts its stub under the body. */
const STACK_BELOW = 576
/** Where each half comes to rest once torn: the pulled one well away, the other recoiled a little. */
const PULLED: Rest = { offset: 24, lean: 4 }
const RECOILED: Rest = { offset: 8, lean: 2 }
const HOME: Rest = { offset: 0, lean: 0 }

const SPRING = 'cubic-bezier(0.34, 1.3, 0.5, 1)'

const label = 'text-[12px] leading-4 font-semibold tracking-[0.08em] text-cui-muted uppercase'

/**
 * An event ticket in the opposite theme: a body with the series, the title, a description and
 * details, and past a perforation a stub with a barcode, its reference and the admission. Drag either half away from the other and it leans open from the far end of the
 * perforation; past the threshold it tears off with a ragged edge and the other half recoils. Let go
 * early and it springs back. To put it back together, remount it with a new `key`.
 */
export function Ticket({
  series,
  venue,
  title,
  description,
  details = [],
  admit = 'One',
  reference,
  orientation = 'horizontal',
  threshold = 96,
  onTear,
  className,
  ...props
}: TicketProps) {
  const root = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const stub = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const mode = useModeAround(root)
  const theme = mode === 'dark' ? 'light' : 'dark'
  const [torn, setTorn] = useState(false)
  const [stacked, setStacked] = useState(orientation === 'vertical')
  const [held, setHeld] = useState<TicketHalf | null>(null)
  const [shapes, setShapes] = useState<Record<TicketHalf, string> | null>(null)
  const rest = useRef<Record<TicketHalf, Rest>>({ body: HOME, stub: HOME })
  const drag = useRef<Drag | null>(null)
  const tore = useRef(onTear)
  tore.current = onTear

  // Cuts both halves to shape (outer corners, the notches, and the torn edge once torn) whenever their size changes.
  useLayoutEffect(() => {
    const r = root.current
    const b = body.current
    const s = stub.current
    if (!r || !b || !s) return
    const update = () => {
      const stack = orientation === 'vertical' || r.offsetWidth < STACK_BELOW
      setStacked(stack)
      setShapes({
        body: halfPath(true, b.offsetWidth, b.offsetHeight, stack, torn),
        stub: halfPath(false, s.offsetWidth, s.offsetHeight, stack, torn),
      })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(r)
    ro.observe(b)
    ro.observe(s)
    return () => ro.disconnect()
  }, [torn, orientation])

  // When the layout flips, torn halves move apart in the new direction.
  useLayoutEffect(() => {
    if (drag.current) return
    for (const half of HALVES) {
      const el = elOf(half)
      if (el) el.style.transform = transformOf(half, stacked, rest.current[half])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stacked])

  function elOf(half: TicketHalf) {
    return half === 'body' ? body.current : stub.current
  }

  function place(half: TicketHalf, at: Rest, cross = 0) {
    const el = elOf(half)
    if (el) el.style.transform = transformOf(half, stacked, at, cross)
  }

  /** Springs a half from wherever it is to `to`, and keeps it there. */
  function settle(half: TicketHalf, to: Rest, duration = 560) {
    rest.current[half] = to
    const el = elOf(half)
    if (!el) return
    const from = el.style.transform || 'none'
    const end = transformOf(half, stacked, to)
    el.style.transform = end
    if (!reduced && from !== end) el.animate([{ transform: from }, { transform: end }], { duration, easing: SPRING })
  }

  function onPointerDown(half: TicketHalf, e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || drag.current || (e.target as Element).closest('button, a, input, select, textarea')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    elOf(half)?.getAnimations().forEach((a) => a.cancel())
    drag.current = { half, id: e.pointerId, x: e.clientX, y: e.clientY, looseAt: torn ? 0 : null, from: rest.current[half] }
    setHeld(half)
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const out = OUT[d.half]
    const along = (stacked ? e.clientY - d.y : e.clientX - d.x) * out
    const across = stacked ? e.clientX - d.x : e.clientY - d.y

    if (d.looseAt === null) {
      // Still attached: it gives a little and leans open, more the further it's pulled.
      const pull = Math.max(0, along)
      place(d.half, { offset: pull * 0.25, lean: Math.min(pull / threshold, 1) * LEAN })
      if (pull < threshold) return
      d.looseAt = along
      d.from = { offset: threshold * 0.25, lean: LEAN }
      setTorn(true)
      settle(other(d.half), RECOILED)
      tore.current?.(d.half)
      return
    }

    // Loose: it follows the pointer, a little looser across the pull.
    const moved = along - d.looseAt
    place(d.half, { offset: d.from.offset + moved, lean: d.from.lean + Math.max(-4, Math.min(4, moved * 0.02)) }, across * 0.5)
  }

  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    setHeld(null)
    if (d.looseAt === null) settle(d.half, HOME)
    else settle(d.half, PULLED, 720)
  }

  const handlers = (half: TicketHalf) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => onPointerDown(half, e),
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
    style: { transformOrigin: originOf(half, stacked) },
    className: cn(
      'relative flex touch-none select-none transition-[filter] duration-300 ease-cui-glide',
      held === half
        ? 'z-10 cursor-grabbing drop-shadow-[0_16px_24px_rgb(var(--cui-shadow-rgb)/0.24)]'
        : 'cursor-grab drop-shadow-[0_8px_16px_rgb(var(--cui-shadow-rgb)/0.12)]',
      half === 'stub' ? (stacked ? 'w-full' : 'w-56 shrink-0') : 'min-w-0 flex-1',
    ),
  })

  return (
    <div
      ref={root}
      data-torn={torn || undefined}
      data-orientation={orientation}
      className={cn('flex max-w-full', orientation === 'vertical' ? 'w-72' : 'w-160', stacked ? 'flex-col' : 'flex-row', className)}
      {...props}
    >
      {/* The body. */}
      <div ref={body} {...handlers('body')}>
        <ThemeScope
          theme={theme}
          className="relative flex w-full flex-col p-6"
          style={{
            clipPath: shapes ? `path('${shapes.body}')` : undefined,
            backgroundImage: 'radial-gradient(120% 64% at 50% 0%, color-mix(in oklab, var(--cui-fg) 8%, transparent), transparent)',
          }}
        >
          {(series || venue) && (
            <div className={cn('flex items-center justify-between gap-4', label)}>
              <span>{series}</span>
              <span className="text-right">{venue}</span>
            </div>
          )}
          <p className="mt-12 text-[32px] leading-none font-extrabold tracking-[-0.04em] text-balance">{title}</p>
          {description && <p className="mt-4 text-[14px] leading-5 text-cui-fg-2">{description}</p>}
          {details.length > 0 && (
            <dl className="mt-6 grid grid-cols-3 gap-4">
              {details.map((detail, i) => (
                <div key={i}>
                  <dt className={label}>{detail.label}</dt>
                  <dd className="mt-1 text-[16px] leading-6 font-bold tabular-nums">{detail.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {/* The perforation, along the edge it shares with the stub. Gone once torn. */}
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute border-dotted border-cui-muted/48 transition-opacity duration-200',
              stacked ? 'inset-x-6 bottom-0 border-b-2' : 'inset-y-6 right-0 border-r-2',
              torn && 'opacity-0',
            )}
          />
        </ThemeScope>
      </div>

      {/* The stub. */}
      <div ref={stub} {...handlers('stub')}>
        <ThemeScope
          theme={theme}
          className={cn('flex w-full gap-6 p-6', stacked ? 'items-center' : 'flex-col justify-between')}
          style={{ clipPath: shapes ? `path('${shapes.stub}')` : undefined }}
        >
          {reference && (
            <div className={cn(stacked && 'min-w-0 flex-1')}>
              <Barcode value={reference} />
              <p className="mt-2 text-center text-[12px] leading-4 font-semibold tracking-[0.24em] text-cui-fg-2 tabular-nums">{reference}</p>
            </div>
          )}
          <div className={cn('flex shrink-0 flex-col', stacked ? 'items-end border-l border-cui-line pl-6' : 'order-first')}>
            <p className={label}>Admit</p>
            <p className="mt-1 text-[24px] leading-8 font-extrabold tracking-[-0.02em]">{admit}</p>
          </div>
        </ThemeScope>
      </div>
    </div>
  )
}

const HALVES = ['body', 'stub'] as const
/** Away from the other half: the body goes up (or left), the stub down (or right). */
const OUT: Record<TicketHalf, -1 | 1> = { body: -1, stub: 1 }
const other = (half: TicketHalf): TicketHalf => (half === 'body' ? 'stub' : 'body')

/** Each half leans open from the far end of the perforation: its right end when stacked, else its bottom end. */
function originOf(half: TicketHalf, stacked: boolean) {
  if (stacked) return half === 'body' ? '100% 100%' : '100% 0'
  return half === 'body' ? '100% 100%' : '0 100%'
}

/** The transform that puts a half at `at`, slid `cross` px the other way. */
function transformOf(half: TicketHalf, stacked: boolean, at: Rest, cross = 0) {
  const out = OUT[half]
  const move = at.offset * out
  // Stacking mirrors the layout across the diagonal, so the turn that opens the gap flips.
  const turn = at.lean * out * (stacked ? -1 : 1)
  const [x, y] = stacked ? [cross, move] : [move, cross]
  return `translate(${round(x)}px, ${round(y)}px) rotate(${round(turn)}deg)`
}

const round = (n: number) => Math.round(n * 100) / 100

/**
 * The outline of one half, as a clip path: square corners, and a V notch at either end of the
 * perforation. Built side by side (the first half on the left, the perforation running down its
 * right edge), then mirrored across the diagonal when stacked.
 */
function halfPath(first: boolean, width: number, height: number, stacked: boolean, torn: boolean) {
  // Mirrored, the side-by-side shape is `height` wide and `width` tall.
  const [w, h] = stacked ? [height, width] : [width, height]
  const n = Math.min(NOTCH, h / 4)
  const teeth = torn ? tearLine(n, h - n) : []
  const points: [number, number][] = first
    ? [
        [0, 0],
        [w - n, 0],
        [w, n],
        ...teeth.map(([y, d]): [number, number] => [w - d, y]),
        [w, h - n],
        [w - n, h],
        [0, h],
      ]
    : [
        [n, 0],
        [w, 0],
        [w, h],
        [n, h],
        [0, h - n],
        // The second half's teeth fill the gaps between the first's, so the two edges would fit back together.
        ...[...teeth].reverse().map(([y, d]): [number, number] => [TOOTH - d, y]),
        [0, n],
      ]
  const pt = ([x, y]: [number, number]) => (stacked ? `${round(y)} ${round(x)}` : `${round(x)} ${round(y)}`)
  return points.map((p, i) => `${i ? 'L' : 'M'}${pt(p)}`).join('') + 'Z'
}

/** The ragged edge between `from` and `to`, as [along, depth] points: uneven, but the same every time. */
function tearLine(from: number, to: number): [number, number][] {
  const points: [number, number][] = []
  for (let i = 0, y = from + 4; y < to - 2; i++) {
    const depth = i % 2 ? TOOTH - ((i * 7) % 3 === 0 ? 1 : 0) : (i * 5) % 3 === 0 ? 1 : 0
    points.push([y, depth])
    y += 8 + (((i * 37) % 5) - 2)
  }
  return points
}

/** Bars for `value`: thin and thick, the same for the same value. Decorative, not a scannable code. */
function Barcode({ value, className }: { value: string; className?: string }) {
  const { d, width } = useMemo(() => {
    let seed = 2166136261
    for (const ch of value) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619)
    const rand = random(seed >>> 0)
    let x = 0
    let d = ''
    const bar = (w: number) => {
      d += `M${x} 0h${w}v32h-${w}Z`
      x += w
    }
    // Guard bars at both ends, and bars and gaps of one to three units between them.
    bar(1)
    x += 1
    bar(1)
    x += 2
    while (x < 120) {
      bar(1 + Math.floor(rand() * 3))
      x += 1 + Math.floor(rand() * 2)
    }
    x += 1
    bar(1)
    x += 1
    bar(1)
    return { d, width: x }
  }, [value])
  return (
    <svg viewBox={`0 0 ${width} 32`} preserveAspectRatio="none" aria-hidden="true" shapeRendering="crispEdges" className={cn('block h-12 w-full', className)}>
      <path d={d} fill="currentColor" />
    </svg>
  )
}

/** A small seeded random number generator (mulberry32), so the art comes out the same every render. */
function random(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The mode around an element: the nearest data-cui-mode above it, else the page's. Follows it as it changes. */
function useModeAround(ref: RefObject<HTMLElement | null>) {
  const [mode, setMode] = useState<'light' | 'dark'>('light')
  useLayoutEffect(() => {
    const scope = ref.current?.parentElement?.closest<HTMLElement>('[data-cui-mode]') ?? document.documentElement
    const read = () => setMode(scope.dataset.cuiMode === 'dark' ? 'dark' : 'light')
    read()
    const mo = new MutationObserver(read)
    mo.observe(scope, { attributes: true, attributeFilter: ['data-cui-mode'] })
    return () => mo.disconnect()
  }, [ref])
  return mode
}
