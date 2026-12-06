import { useLayoutEffect, useRef, useState, type ComponentProps, type MouseEventHandler, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import { RimButton } from '@/components/rim-button/rim-button'
import { ThemeScope } from '@/hooks/use-theme'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/cn'

export interface TicketProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** Your mark, at the top of the stub. */
  logo?: ReactNode
  /** What the ticket is for, e.g. Lifetime license. */
  name: ReactNode
  /** The price as shown, e.g. $49. */
  price: ReactNode
  /** One line under the price. */
  note?: ReactNode
  /** What it includes, one line each, with a check in front. */
  features?: ReactNode[]
  /** The button's label. Leave it out for a ticket with no button. */
  action?: ReactNode
  onAction?: MouseEventHandler<HTMLButtonElement>
  /**
   * horizontal: the stub beside the body, stacking on its own when there's no room (default).
   * vertical: the stub on top of the body, always, at a narrower width.
   */
  orientation?: 'horizontal' | 'vertical'
  /** How far either half has to be pulled before it tears off, in px. Default 96. */
  threshold?: number
  /** Called once, when the halves come apart, with the half that was pulled. */
  onTear?: (half: TicketHalf) => void
}

export type TicketHalf = 'stub' | 'body'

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

/** Radius of the notches at either end of the perforation. */
const NOTCH = 8
/** How deep the torn edge's teeth go. */
const TOOTH = 4
/** How far the held half leans open as it reaches the threshold, in degrees. */
const LEAN = 6
/** Below this width the stub sits on top of the body instead of beside it. */
const STACK_BELOW = 576
/** Where each half comes to rest once torn: the pulled one well away, the other recoiled a little. */
const PULLED: Rest = { offset: 24, lean: 4 }
const RECOILED: Rest = { offset: 8, lean: 2 }
const HOME: Rest = { offset: 0, lean: 0 }

const SPRING = 'cubic-bezier(0.34, 1.3, 0.5, 1)'

/**
 * A ticket in two halves joined by a perforation: a stub in the opposite theme with the name and
 * price, and a body with what's included and a button. Drag either half away from the other and it
 * leans open from the far end of the perforation; past the threshold it tears off with a ragged edge
 * and the other half recoils. Let go early and it springs back. Vertical puts the stub on top; horizontal does too when narrow.
 * To put it back together, remount it with a new `key`.
 */
export function Ticket({
  logo,
  name,
  price,
  note,
  features = [],
  action,
  onAction,
  orientation = 'horizontal',
  threshold = 96,
  onTear,
  className,
  ...props
}: TicketProps) {
  const root = useRef<HTMLDivElement>(null)
  const stub = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const mode = useModeAround(root)
  const [torn, setTorn] = useState(false)
  const [stacked, setStacked] = useState(false)
  const [held, setHeld] = useState<TicketHalf | null>(null)
  const [shapes, setShapes] = useState<Record<TicketHalf, string> | null>(null)
  const rest = useRef<Record<TicketHalf, Rest>>({ stub: HOME, body: HOME })
  const drag = useRef<Drag | null>(null)
  const tore = useRef(onTear)
  tore.current = onTear

  // Cuts both halves to shape (outer corners, the notches, and the torn edge once torn) whenever their size changes.
  useLayoutEffect(() => {
    const r = root.current
    const s = stub.current
    const b = body.current
    if (!r || !s || !b) return
    const update = () => {
      const stack = orientation === 'vertical' || r.offsetWidth < STACK_BELOW
      const radius = parseFloat(getComputedStyle(r).getPropertyValue('--cui-card-radius')) || 24
      setStacked(stack)
      setShapes({
        stub: halfPath('stub', s.offsetWidth, s.offsetHeight, radius, stack, torn),
        body: halfPath('body', b.offsetWidth, b.offsetHeight, radius, stack, torn),
      })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(r)
    ro.observe(s)
    ro.observe(b)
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
    return half === 'stub' ? stub.current : body.current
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
        : 'cursor-grab drop-shadow-[0_2px_4px_rgb(var(--cui-shadow-rgb)/0.04)]',
      half === 'stub' ? (stacked ? 'w-full' : 'w-72 shrink-0') : 'min-w-0 flex-1',
    ),
  })

  return (
    <div ref={root} data-torn={torn || undefined} data-orientation={orientation} className={cn('flex max-w-full', orientation === 'vertical' ? 'w-80' : 'w-152', stacked ? 'flex-col' : 'flex-row', className)} {...props}>
      {/* The stub. */}
      <div ref={stub} {...handlers('stub')}>
        <ThemeScope
          theme={mode === 'dark' ? 'light' : 'dark'}
          className="flex w-full flex-col p-6"
          style={{ clipPath: shapes ? `path('${shapes.stub}')` : undefined }}
        >
          {logo && <div className="mb-8 flex">{logo}</div>}
          <p className="text-[24px] leading-8 font-bold tracking-[-0.02em]">{name}</p>
          <p className="mt-2 text-[32px] leading-none font-extrabold tracking-[-0.04em] tabular-nums">{price}</p>
          {note && <p className="mt-4 text-[12px] text-cui-muted">{note}</p>}
        </ThemeScope>
      </div>

      {/* The body. */}
      <div ref={body} {...handlers('body')}>
        <div className="relative flex w-full flex-col justify-center bg-cui-surface p-2" style={{ clipPath: shapes ? `path('${shapes.body}')` : undefined }}>
          {/* The perforation, along the edge it shares with the stub. Gone once torn. */}
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute border-dotted border-cui-line-strong transition-opacity duration-200',
              stacked ? 'inset-x-4 top-1 border-t-2' : 'inset-y-4 left-1 border-l-2',
              torn && 'opacity-0',
            )}
          />
          {features.length > 0 && (
            <ul className="grid gap-3 p-4">
              {features.map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-[14px] leading-5 text-cui-fg-2">
                  <Check />
                  {feature}
                </li>
              ))}
            </ul>
          )}
          {action && (
            <RimButton size="lg" className="mt-2 w-full rounded-[calc(var(--cui-card-radius)-8px)] text-[14px]" onClick={onAction}>
              {action}
              <ArrowUpRight />
            </RimButton>
          )}
        </div>
      </div>
    </div>
  )
}

const HALVES = ['stub', 'body'] as const
/** Away from the other half: the stub goes left (or up), the body right (or down). */
const OUT: Record<TicketHalf, -1 | 1> = { stub: -1, body: 1 }
const other = (half: TicketHalf): TicketHalf => (half === 'stub' ? 'body' : 'stub')

/** Each half leans open from the far end of the perforation: its bottom end, or its right end when stacked. */
function originOf(half: TicketHalf, stacked: boolean) {
  if (stacked) return half === 'stub' ? '100% 100%' : '100% 0'
  return half === 'stub' ? '100% 100%' : '0 100%'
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

type Cmd = ['M' | 'L', number, number] | ['A', number, number, number, 0 | 1]

/**
 * The outline of one half, as a clip path. Built side by side (stub on the left, the perforation
 * running down its right edge), then mirrored across the diagonal when stacked.
 */
function halfPath(half: TicketHalf, width: number, height: number, radius: number, stacked: boolean, torn: boolean) {
  // Mirrored, the side-by-side shape is `height` wide and `width` tall.
  const [w, h] = stacked ? [height, width] : [width, height]
  const r = Math.min(radius, w / 2, h / 2)
  const n = Math.min(NOTCH, h / 4)
  const teeth = torn ? tearLine(n, h - n) : []
  const cmds: Cmd[] =
    half === 'stub'
      ? [
          ['M', r, 0],
          ['L', w - n, 0],
          ['A', n, w, n, 0],
          ...teeth.map(([y, d]): Cmd => ['L', w - d, y]),
          ['L', w, h - n],
          ['A', n, w - n, h, 0],
          ['L', r, h],
          ['A', r, 0, h - r, 1],
          ['L', 0, r],
          ['A', r, r, 0, 1],
        ]
      : [
          ['M', n, 0],
          ['L', w - r, 0],
          ['A', r, w, r, 1],
          ['L', w, h - r],
          ['A', r, w - r, h, 1],
          ['L', n, h],
          ['A', n, 0, h - n, 0],
          // The body's teeth fill the gaps between the stub's, so the two edges would fit back together.
          ...[...teeth].reverse().map(([y, d]): Cmd => ['L', TOOTH - d, y]),
          ['L', 0, n],
          ['A', n, n, 0, 0],
        ]
  const pt = (x: number, y: number) => (stacked ? `${round(y)} ${round(x)}` : `${round(x)} ${round(y)}`)
  return (
    cmds
      .map((c) => (c[0] === 'A' ? `A${c[1]} ${c[1]} 0 0 ${stacked ? 1 - c[4] : c[4]} ${pt(c[2], c[3])}` : `${c[0]}${pt(c[1], c[2])}`))
      .join('') + 'Z'
  )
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

function Check() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-cui-fg">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

function ArrowUpRight() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d="M7 7h10v10M7 17 17 7" />
    </svg>
  )
}
