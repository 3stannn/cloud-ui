import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

/* ───────── Store ───────── */

export type ToastTone = 'default' | 'success' | 'warning' | 'danger'

export interface ToastOptions {
  title: ReactNode
  description?: ReactNode
  tone?: ToastTone
  /** A text button on the right, e.g. Undo. Clicking it also dismisses the toast. */
  action?: { label: string; onClick: () => void }
  /** Milliseconds before it leaves on its own. Infinity keeps it until dismissed. */
  duration?: number
}

interface ToastRecord extends ToastOptions {
  id: number
  closing: boolean
}

const EXIT_MS = 200
let toasts: ToastRecord[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/**
 * Show a toast from anywhere, e.g. an event handler. Needs one <Toaster /> mounted.
 *
 *   toast('Saved')
 *   toast({ title: 'File deleted', action: { label: 'Undo', onClick: restore } })
 */
export function toast(options: ToastOptions | string) {
  const id = nextId++
  toasts = [...toasts, { ...(typeof options === 'string' ? { title: options } : options), id, closing: false }]
  emit()
  return id
}

/** Slide a toast out early, e.g. once the thing it reports has finished. */
export function dismissToast(id: number) {
  if (!toasts.some((t) => t.id === id && !t.closing)) return
  toasts = toasts.map((t) => (t.id === id ? { ...t, closing: true } : t))
  emit()
  window.setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id)
    emit()
  }, EXIT_MS)
}

/* ───────── Toaster ───────── */

// Centered with auto margins rather than a -50% translate, which would put the deck on a half pixel
// (and blur it) whenever the window leaves it an odd width.
const positions = {
  'bottom-right': 'bottom-4 right-4',
  'bottom-center': 'bottom-4 inset-x-0 mx-auto',
  'top-right': 'top-4 right-4',
  'top-center': 'top-4 inset-x-0 mx-auto',
} as const

type Position = keyof typeof positions

const tones: Record<ToastTone, { color: string; d: string }> = {
  default: { color: 'text-cui-muted', d: 'M12 16v-4M12 8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z' },
  success: { color: 'text-cui-success', d: 'm9 12 2 2 4-4M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z' },
  warning: { color: 'text-cui-warning', d: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z' },
  danger: { color: 'text-cui-danger', d: 'M15 9l-6 6M9 9l6 6M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z' },
}

/** Space between toasts when fanned out. */
const GAP = 8
/** How far each card behind the front one peeks out when stacked. */
const PEEK = 8
/** How much smaller each card behind gets when stacked. */
const SHRINK = 0.05
/** How far a new toast travels in from. */
const ENTER = 16

interface Layout {
  /** 0 is the newest, in front. */
  index: number
  /** Distance from the anchored edge. */
  offset: number
  scale: number
  height?: number
  /** Stacked behind the front card, so its content is hidden. */
  tucked: boolean
}

export interface ToasterProps {
  position?: Position
  /** How many show at once; older ones wait their turn. */
  max?: number
  /** Default for toasts that don't set their own. */
  duration?: number
}

/**
 * Where toasts appear. Mount one near the root of the app. Toasts stack into a deck, newest in
 * front; hovering (or tabbing into) the deck fans them all out and pauses their clocks.
 */
export function Toaster({ position = 'bottom-right', max = 3, duration = 4000 }: ToasterProps) {
  const all = useSyncExternalStore(subscribe, () => toasts, () => toasts)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [heights, setHeights] = useState<Record<number, number>>({})
  const layouts = useRef(new Map<number, Layout>())
  const ref = useRef<HTMLElement>(null)
  const top = position.startsWith('top')
  const expanded = hovered || focused

  // Shown as a manual popover, so it sits in the top layer: above dialogs, and pinned to the
  // viewport even inside a transformed parent. It still inherits the theme of where it's mounted.
  useEffect(() => {
    const el = ref.current
    if (!el?.showPopover) return
    el.showPopover()
    return () => {
      if (el.matches(':popover-open')) el.hidePopover()
    }
  }, [])

  // Once the last toast is gone the deck has no area left to leave, so fold it back up. A removed
  // toast takes its focused button with it without firing blur, so check focus again too.
  useEffect(() => {
    if (all.length === 0) setHovered(false)
    if (!ref.current?.contains(document.activeElement)) setFocused(false)
  }, [all])

  // Newest first. Closing toasts drop out right away so the rest close the gap while they fade.
  const live = all.filter((t) => !t.closing).slice(-max).reverse()
  const frontHeight = live[0] && heights[live[0].id]
  let offset = 0
  live.forEach((t, index) => {
    const h = heights[t.id]
    layouts.current.set(t.id, {
      index,
      offset: expanded ? offset : index * PEEK,
      scale: expanded ? 1 : 1 - index * SHRINK,
      // Cards behind take the front card's height, so the deck reads as even layers.
      height: expanded || index === 0 ? h : frontHeight,
      tucked: !expanded && index > 0,
    })
    offset += (h ?? 0) + GAP
  })
  for (const id of layouts.current.keys()) if (!all.some((t) => t.id === id)) layouts.current.delete(id)

  // A closing toast keeps the spot it last had; one that never showed has none and isn't drawn.
  const drawn = all.filter((t) => layouts.current.has(t.id) && (t.closing || live.includes(t)))
  const deckHeight = live.length === 0 ? 0 : expanded ? offset - GAP : (frontHeight ?? 0) + (live.length - 1) * PEEK

  return (
    <section
      ref={ref}
      popover="manual"
      aria-label="Notifications"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      // Keyboard focus only: a click already comes with hover, and shouldn't hold the deck open.
      onFocus={(e) => {
        if (e.target.matches(':focus-visible')) setFocused(true)
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
      style={{ height: deckHeight }}
      className={cn(
        'fixed inset-auto z-100 m-0 w-88 max-w-[calc(100vw-32px)] overflow-visible border-0 bg-transparent p-0 text-cui-fg',
        positions[position],
      )}
    >
      {drawn.map((t) => (
        <ToastItem
          key={t.id}
          toast={t}
          layout={layouts.current.get(t.id)!}
          top={top}
          paused={expanded}
          duration={t.duration ?? duration}
          onHeight={(h) => setHeights((prev) => (prev[t.id] === h ? prev : { ...prev, [t.id]: h }))}
        />
      ))}
    </section>
  )
}

function ToastItem({
  toast: t,
  layout,
  top,
  paused,
  duration,
  onHeight,
}: {
  toast: ToastRecord
  layout: Layout
  top: boolean
  paused: boolean
  duration: number
  onHeight: (h: number) => void
}) {
  const [shown, setShown] = useState(false)
  const remaining = useRef(duration)
  const content = useRef<HTMLDivElement>(null)
  const report = useRef(onHeight)
  report.current = onHeight
  const tone = tones[t.tone ?? 'default']

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  // Measure the content's natural height, which the deck uses to stack and fan out.
  useLayoutEffect(() => {
    const el = content.current
    if (!el) return
    report.current(el.offsetHeight)
    const observer = new ResizeObserver(() => report.current(el.offsetHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Count down only while not paused, keeping what's left across pauses.
  useEffect(() => {
    if (paused || t.closing || !Number.isFinite(remaining.current)) return
    const started = Date.now()
    const timer = window.setTimeout(() => dismissToast(t.id), remaining.current)
    return () => {
      window.clearTimeout(timer)
      remaining.current -= Date.now() - started
    }
  }, [paused, t.closing, t.id])

  const open = shown && !t.closing
  // Bottom decks grow upward, top decks grow downward.
  const dir = top ? 1 : -1
  const y = dir * layout.offset - (shown ? 0 : dir * ENTER)

  return (
    <div
      role="status"
      aria-live="polite"
      data-open={open || undefined}
      style={{
        [top ? 'top' : 'bottom']: 0,
        zIndex: 100 - layout.index,
        height: layout.height,
        translate: `0 ${y}px`,
        scale: open ? layout.scale : layout.scale * 0.96,
        transformOrigin: top ? 'bottom center' : 'top center',
      }}
      className={cn(
        'absolute inset-x-0 overflow-hidden rounded-2xl bg-cui-raised ring-1 ring-cui-line',
        'shadow-[0_1px_4px_rgb(var(--cui-shadow-rgb)/0.05),0_16px_48px_-16px_rgb(var(--cui-shadow-rgb)/0.24)]',
        'opacity-0 transition-[opacity,scale,translate,height] duration-200 ease-cui-glide',
        'data-open:opacity-100 data-open:duration-400',
      )}
    >
      <div
        ref={content}
        inert={layout.tucked || undefined}
        className={cn(
          'flex items-start gap-2 p-2 transition-opacity duration-200 ease-cui-glide',
          layout.tucked && 'opacity-0',
        )}
      >
        <span className={cn('flex size-8 shrink-0 items-center justify-center', tone.color)}>
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={tone.d} />
          </svg>
        </span>
        <div className="min-w-0 flex-1 py-2 text-[14px] leading-4">
          <p className="font-semibold text-cui-fg">{t.title}</p>
          {t.description && <p className="mt-1 text-cui-fg-2">{t.description}</p>}
        </div>
        {t.action && (
          <button
            type="button"
            onClick={() => {
              t.action?.onClick()
              dismissToast(t.id)
            }}
            className="h-8 shrink-0 cursor-pointer rounded-lg px-3 text-[12px] font-semibold text-cui-fg transition-[background-color,scale] duration-300 ease-cui-spring hover:bg-cui-fill active:scale-[0.95] active:duration-100"
          >
            {t.action.label}
          </button>
        )}
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => dismissToast(t.id)}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-cui-muted transition-[background-color,color,scale] duration-300 ease-cui-spring hover:bg-cui-fill hover:text-cui-fg active:scale-[0.9] active:duration-100"
        >
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
