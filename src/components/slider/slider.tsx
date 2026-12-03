import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/cn'

// Bars are fixed-width pills `gap` px apart, so the track is ticks × bar + (ticks − 1) × gap wide.
// In a narrower container the track shrinks to fit and the gaps tighten; the bars keep their width.
const sizes = {
  sm: { bar: 'h-3 w-0.5', barPx: 2, gap: 2, track: 'py-2', label: 'text-[12px]', wrap: 'gap-3' },
  md: { bar: 'h-4 w-0.5', barPx: 2, gap: 4, track: 'py-2', label: 'text-[12px]', wrap: 'gap-4' },
  lg: { bar: 'h-6 w-1', barPx: 4, gap: 4, track: 'py-3', label: 'text-[16px]', wrap: 'gap-6' },
} as const

// Unlit and lit bar opacity. The bar at the edge sits in between, by how far the value is into it.
const DIM = 0.15
const LIT = 0.85

// While dragging, bars around the pointer rise a little, falling off over about this many bars.
const LIFT = 0.3
const LIFT_SPREAD = 2.2

// The lit edge, the lift and the lift's center each follow their target on a critically damped
// spring, so they keep their speed when the target moves again and never overshoot.
// Higher is snappier: a spring settles in about 6.6 / speed seconds.
const SPEED = {
  /** The lit edge while the pointer drags it: close behind the finger. */
  drag: 48,
  /** The lit edge after a jump (a click far away, a key, a new value prop): the bars light in a sweep. */
  jump: 24,
  /** The lift's center, which follows the pointer itself rather than the stepped value. */
  center: 60,
  /** The lift rising on press and settling on release. */
  lift: 26,
} as const

/** Moves a critically damped spring `dt` seconds on. Exact, so it is stable at any frame rate. */
function spring(x: number, v: number, to: number, speed: number, dt: number): [number, number] {
  const d = x - to
  const b = v + speed * d
  const e = Math.exp(-speed * dt)
  return [to + (d + b * dt) * e, (v - speed * b * dt) * e]
}

export interface SliderProps {
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  /**
   * Called when the number of lit bars changes from a drag or key press (not from a new `value` prop).
   * `lit` is 0–ticks. E.g. to play a detent tick: `playSlider({ position: lit / ticks })`.
   */
  onTickChange?: (lit: number, ticks: number) => void
  min?: number
  max?: number
  step?: number
  /** How many bars the track has. Default 40. */
  ticks?: number
  size?: keyof typeof sizes
  /** Show the value to the right of the track. Default true. */
  showValue?: boolean
  /** Format the shown value, e.g. (v) => `${v}%`. */
  format?: (value: number) => string
  /** Accessible name, e.g. 'Volume'. */
  label?: string
  /** Adds a hidden input so the value submits with a form. */
  name?: string
  disabled?: boolean
  className?: string
}

/**
 * A stepped slider drawn as a row of bars: the bars up to the value light up.
 * Drag or click anywhere on the track; arrows, Page Up/Down, Home and End work from the keyboard.
 */
export function Slider({
  value: valueProp,
  defaultValue = 50,
  onValueChange,
  onTickChange,
  min = 0,
  max = 100,
  step = 1,
  ticks = 40,
  size = 'md',
  showValue = true,
  format = String,
  label,
  name,
  disabled,
  className,
}: SliderProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const trackRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  // Focus taken by a click or drag shows no ring; a key press brings it back.
  const [pointerFocus, setPointerFocus] = useState(false)
  const s = sizes[size]

  // Pointer events can arrive faster than renders; keep the latest value at hand.
  const latest = useRef(value)
  latest.current = value

  const span = max - min || 1
  const snap = (v: number) => {
    const stepped = Math.round((v - min) / step) * step + min
    return Math.min(max, Math.max(min, Number(stepped.toFixed(10))))
  }
  const litFor = (v: number) => Math.round(((v - min) / span) * ticks)
  const lit = litFor(value)
  // The value in bars, with its fraction: 2.4 means two bars full and the third 40% lit.
  const pos = ((value - min) / span) * ticks

  // The bars are painted from a spring-driven copy of `pos`, once per frame, straight onto their styles.
  // React only renders when the value changes; per-bar CSS transitions restarted on every pointer move
  // and never caught up, which is what made dragging feel smeared.
  const reduceMotion = useReducedMotion()
  const bars = useRef<(HTMLSpanElement | null)[]>([])
  const motion = useRef({
    pos,
    posV: 0,
    lift: 0,
    liftV: 0,
    center: pos,
    centerV: 0,
    // Targets. `center` is where the pointer is, in bars, so the lift glides with the finger between steps.
    to: { pos, lift: 0, center: pos },
    dragging: false,
    frame: 0,
    last: 0,
  })

  const paint = () => {
    const m = motion.current
    for (let i = 0; i < bars.current.length; i++) {
      const el = bars.current[i]
      if (!el) continue
      const fill = Math.min(1, Math.max(0, m.pos - i))
      const lift = 1 + LIFT * m.lift * Math.exp(-((i + 0.5 - m.center) ** 2) / (2 * LIFT_SPREAD ** 2))
      el.style.opacity = String(DIM + (LIT - DIM) * fill)
      // No transform when the bar is at rest, so it draws as crisply as any other box.
      el.style.scale = lift > 1.0005 ? `1 ${lift}` : ''
    }
  }

  const tick = (now: number) => {
    const m = motion.current
    const dt = m.last ? Math.min(0.1, (now - m.last) / 1000) : 1 / 60
    m.last = now
    // Close behind a drag, but a press far from the lit edge still sweeps over to it.
    const near = Math.abs(m.to.pos - m.pos) < 3
    ;[m.pos, m.posV] = spring(m.pos, m.posV, m.to.pos, m.dragging && near ? SPEED.drag : SPEED.jump, dt)
    ;[m.center, m.centerV] = spring(m.center, m.centerV, m.to.center, SPEED.center, dt)
    ;[m.lift, m.liftV] = spring(m.lift, m.liftV, m.to.lift, SPEED.lift, dt)
    const settled =
      Math.abs(m.pos - m.to.pos) < 1e-3 &&
      Math.abs(m.posV) < 1e-2 &&
      Math.abs(m.center - m.to.center) < 1e-3 &&
      Math.abs(m.centerV) < 1e-2 &&
      Math.abs(m.lift - m.to.lift) < 1e-3 &&
      Math.abs(m.liftV) < 1e-2
    if (settled) {
      Object.assign(m, { pos: m.to.pos, center: m.to.center, lift: m.to.lift, posV: 0, centerV: 0, liftV: 0 })
      m.frame = 0
      m.last = 0
    } else {
      m.frame = requestAnimationFrame(tick)
    }
    paint()
  }

  const animate = () => {
    const m = motion.current
    if (reduceMotion) {
      cancelAnimationFrame(m.frame)
      Object.assign(m, { pos: m.to.pos, center: m.to.center, lift: 0, posV: 0, centerV: 0, liftV: 0, frame: 0, last: 0 })
      paint()
    } else if (!m.frame) {
      m.frame = requestAnimationFrame(tick)
    }
  }

  // Lines a few px wide go faint and uneven when they land between device pixels, which happens whenever
  // the slider is centered or the track shrinks. So each bar gets a whole-pixel width and is nudged onto
  // the pixel grid, all at one even spacing (a narrow track can end a pixel or two short).
  const nudges = useRef<number[]>([])
  const snapToPixels = () => {
    const els = bars.current.filter((el): el is HTMLSpanElement => !!el)
    const n = els.length
    if (!n) return
    const dpr = window.devicePixelRatio || 1
    // Under CSS zoom (a demo shrunk to fit, say) a px here is `zoom` px on screen, so widths and nudges,
    // which are set in this px, are worked out on screen and divided back.
    const zoom = (els[0] as { currentCSSZoom?: number }).currentCSSZoom || 1
    const width = Math.max(1, Math.round(s.barPx * zoom * dpr)) / (zoom * dpr)
    for (const el of els) el.style.width = `${width}px`
    // Where the flex row put each bar on screen, without the nudge it already has.
    const lefts = els.map((el, i) => el.getBoundingClientRect().left - (nudges.current[i] ?? 0) * zoom)
    const pitch = n > 1 ? (lefts[n - 1] - lefts[0]) / (n - 1) : 0
    const snappedPitch = Math.floor(pitch * dpr + 1e-3) / dpr
    const start = Math.round(lefts[0] * dpr) / dpr
    nudges.current = lefts.map((left, i) => (start + i * snappedPitch - left) / zoom)
    els.forEach((el, i) => {
      const nudge = nudges.current[i]
      el.style.translate = Math.abs(nudge) < 1e-4 ? '' : `${nudge}px 0`
    })
  }

  // After every render: aim at the current value and paint, so new bars (a change of `ticks`) get styled before they show.
  useLayoutEffect(() => {
    motion.current.to.pos = pos
    motion.current.dragging = dragging
    motion.current.to.lift = dragging ? 1 : 0
    snapToPixels()
    paint()
    animate()
  })

  // Re-snap when the track resizes or the slider moves: its own box or its parent's changes size, the page
  // reflows (a scrollbar appears, fonts load), the window resizes or the zoom changes.
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const observer = new ResizeObserver(() => snapToPixels())
    for (const el of [track, track.parentElement, track.parentElement?.parentElement, document.documentElement]) {
      if (el) observer.observe(el)
    }
    let live = true
    document.fonts?.ready.then(() => live && snapToPixels())
    window.addEventListener('resize', snapToPixels)
    // A new pixel ratio (browser zoom, a move to another screen) doesn't always fire resize.
    let ratio: MediaQueryList | undefined
    const watchRatio = () => {
      ratio?.removeEventListener('change', onRatio)
      ratio = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
      ratio.addEventListener('change', onRatio)
    }
    const onRatio = () => {
      watchRatio()
      snapToPixels()
    }
    watchRatio()
    return () => {
      live = false
      observer.disconnect()
      window.removeEventListener('resize', snapToPixels)
      ratio?.removeEventListener('change', onRatio)
    }
  }, [size, ticks])
  useEffect(() => {
    const m = motion.current
    return () => {
      cancelAnimationFrame(m.frame)
      m.frame = 0
    }
  }, [])

  const commit = (next: number) => {
    next = snap(next)
    const prev = latest.current
    if (next === prev) return
    latest.current = next
    setValue(next)
    const nextLit = litFor(next)
    if (nextLit !== litFor(prev)) onTickChange?.(nextLit, ticks)
  }

  const fromPointer = (e: PointerEvent, press = false) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return
    const fraction = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    const m = motion.current
    m.to.center = fraction * ticks
    // A fresh press lifts the bars under the pointer, rather than sliding the lift over from the last drag.
    if (press && m.lift < 0.05) Object.assign(m, { center: m.to.center, centerV: 0 })
    commit(min + fraction * span)
    animate()
  }

  const onKeyDown = (e: KeyboardEvent) => {
    setPointerFocus(false)
    const big = Math.max(step, Math.round(span / 10 / step) * step)
    const by: Record<string, number> = {
      ArrowRight: step,
      ArrowUp: step,
      ArrowLeft: -step,
      ArrowDown: -step,
      PageUp: big,
      PageDown: -big,
    }
    if (e.key in by) commit(latest.current + by[e.key] * (e.shiftKey && e.key.startsWith('Arrow') ? 10 : 1))
    else if (e.key === 'Home') commit(min)
    else if (e.key === 'End') commit(max)
    else return
    e.preventDefault()
  }

  return (
    <div
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={format(value)}
      aria-disabled={disabled || undefined}
      onKeyDown={disabled ? undefined : onKeyDown}
      onBlur={() => setPointerFocus(false)}
      style={pointerFocus ? { outline: 'none' } : undefined}
      className={cn(
        'inline-flex min-w-0 max-w-full select-none items-center rounded-lg touch-none',
        'aria-disabled:pointer-events-none aria-disabled:opacity-50',
        s.wrap,
        className,
      )}
    >
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.preventDefault()
          e.currentTarget.setPointerCapture(e.pointerId)
          setPointerFocus(true)
          ;(e.currentTarget.parentElement as HTMLElement | null)?.focus()
          setDragging(true)
          fromPointer(e, true)
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && fromPointer(e)}
        onLostPointerCapture={() => setDragging(false)}
        style={{ width: ticks * s.barPx + (ticks - 1) * s.gap }}
        className={cn('flex min-w-0 shrink cursor-pointer items-center justify-between', dragging && 'cursor-grabbing', s.track)}
      >
        {Array.from({ length: ticks }, (_, i) => (
          // Opacity and scale are set per frame by `paint`, not here, so a render never snaps a bar mid-glide.
          <span
            key={i}
            ref={(el) => {
              bars.current[i] = el
            }}
            data-lit={i < lit || undefined}
            className={cn('shrink-0 rounded-full bg-cui-fg', s.bar)}
          />
        ))}
      </div>
      {showValue && (
        <span aria-hidden="true" className={cn('min-w-[3ch] text-right font-medium leading-none text-cui-muted tabular-nums', s.label)}>
          {format(value)}
        </span>
      )}
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  )
}
