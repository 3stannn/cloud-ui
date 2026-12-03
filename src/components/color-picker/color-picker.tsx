import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react'
import { flushSync } from 'react-dom'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

/* ───────── Color math ───────── */

/** Hue 0–360, saturation and brightness 0–1. */
export interface Hsv {
  h: number
  s: number
  v: number
}

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n))

/** '#1F6EF0' for an HSV color. */
export function hsvToHex({ h, s, v }: Hsv) {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6
    return v - v * s * clamp(Math.min(k, 4 - k), 0, 1)
  }
  return `#${[5, 3, 1].map((n) => Math.round(channel(n) * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}

/** '#1F6EF0' for any 3- or 6-digit hex, with or without '#', or null if it isn't one. */
export function normalizeHex(hex: string) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const digits = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return `#${digits.toUpperCase()}`
}

/**
 * The HSV color for a hex. Grays have no hue and black has no saturation, so those are taken
 * from `prev`; that way dragging into a corner and back doesn't lose them.
 */
export function hexToHsv(hex: string, prev?: Hsv): Hsv | null {
  const n = normalizeHex(hex)
  if (!n) return null
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(n.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const d = max - Math.min(r, g, b)
  let h = prev?.h ?? 0
  if (d) {
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
    h = (h * 60 + 360) % 360
  }
  return { h, s: max ? d / max : (prev?.s ?? 0), v: max }
}

/* ───────── Picker ───────── */

// The thumbs are 16px across and stop at the edges, so their centers run from 8px in to 8px short.
const INSET = 8
const along = (fraction: number) => `calc(${INSET}px + ${fraction} * (100% - ${INSET * 2}px))`

const HUE_STOPS = [0, 60, 120, 180, 240, 300, 360]
const hueTrack = `linear-gradient(to right, ${HUE_STOPS.map((h, i) => `hsl(${h} 100% 50%) ${along(i / 6)}`).join(', ')})`

// A white ring with a faint dark edge, so it shows on white, black and every hue in between.
const thumb =
  'pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.12),0_1px_4px_rgb(0_0_0/0.2)] transition-[scale] duration-300 ease-cui-spring'

// A hairline inside the area and the hue bar, so their dark and light ends don't melt into the panel.
const edge = 'shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--cui-fg)_8%,transparent)]'

export interface ColorPickerProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The color as a hex, e.g. '#1F6EF0'. Always reported as '#RRGGBB', uppercase. */
  value?: string
  defaultValue?: string
  onValueChange?: (hex: string) => void
  /** Called when a press on the color area or the hue starts a drag. E.g. to play a sound: `() => playLift()`. */
  onDragStart?: () => void
  /** Called when that drag is let go. E.g. `() => playThud()`. */
  onDragEnd?: () => void
  /** Accessible name for the picker, e.g. 'Accent'. Default 'Color'. */
  label?: string
  /** Adds a hidden input so the value submits with a form. */
  name?: string
  disabled?: boolean
}

/**
 * Pick a color by dragging: across the area for saturation and brightness, and along the bar
 * for hue. Both work from the keyboard too: arrows by 1% or 1°, with Shift by 10.
 * Set a width with className, e.g. 'w-full'.
 */
export function ColorPicker({
  value: valueProp,
  defaultValue = '#1F6EF0',
  onValueChange,
  onDragStart,
  onDragEnd,
  label = 'Color',
  name,
  disabled,
  className,
  ...props
}: ColorPickerProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value) ?? { h: 0, s: 0, v: 0 })
  const [dragging, setDragging] = useState<'area' | 'hue' | null>(null)
  // Focus taken by a press shows no ring; a key press or Tab brings it back.
  const [pointerFocus, setPointerFocus] = useState(false)

  // A new value from outside (not one this panel just set) moves the thumbs to it.
  const hex = normalizeHex(value)
  if (hex && hex !== hsvToHex(hsv)) setHsv(hexToHsv(hex, hsv)!)

  // Pointer moves can arrive faster than renders; keep the latest color at hand.
  const latest = useRef(hsv)
  latest.current = hsv

  const update = (patch: Partial<Hsv>) => {
    const next = { ...latest.current, ...patch }
    latest.current = next
    setHsv(next)
    const nextHex = hsvToHex(next)
    if (nextHex !== hex) setValue(nextHex)
  }

  /* Pointer: a press jumps to the point and a drag follows it. */
  const fraction = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return {
      x: clamp((e.clientX - r.left - INSET) / Math.max(1, r.width - INSET * 2)),
      y: clamp((e.clientY - r.top - INSET) / Math.max(1, r.height - INSET * 2)),
    }
  }

  const apply = (target: 'area' | 'hue', e: PointerEvent<HTMLElement>) => {
    const f = fraction(e)
    update(target === 'area' ? { s: f.x, v: 1 - f.y } : { h: f.x * 360 })
  }

  const dragProps = (target: 'area' | 'hue') => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      // Focus first: moving it from the other slider blurs that one, which would clear the flag.
      e.currentTarget.focus({ preventScroll: true })
      setPointerFocus(true)
      setDragging(target)
      apply(target, e)
      onDragStart?.()
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      // React would render a move in a later task, after this frame is drawn, so the thumb would
      // trail the pointer by a frame (and the cursor is hidden, so that lag is all you feel).
      // Rendering now puts it under the pointer in the same frame.
      if (e.currentTarget.hasPointerCapture(e.pointerId)) flushSync(() => apply(target, e))
    },
    onLostPointerCapture: () => {
      setDragging(null)
      onDragEnd?.()
    },
    onBlur: () => setPointerFocus(false),
  })

  /* Keyboard: arrows move by 1% or 1°, with Shift by 10. */
  const onAreaKeyDown = (e: KeyboardEvent) => {
    setPointerFocus(false)
    const step = e.shiftKey ? 0.1 : 0.01
    const by: Record<string, Partial<Hsv>> = {
      ArrowLeft: { s: clamp(hsv.s - step) },
      ArrowRight: { s: clamp(hsv.s + step) },
      ArrowUp: { v: clamp(hsv.v + step) },
      ArrowDown: { v: clamp(hsv.v - step) },
    }
    if (!(e.key in by)) return
    e.preventDefault()
    update(by[e.key])
  }

  const onHueKeyDown = (e: KeyboardEvent) => {
    setPointerFocus(false)
    const step = e.shiftKey ? 10 : 1
    const by: Record<string, number> = {
      ArrowLeft: hsv.h - step,
      ArrowDown: hsv.h - step,
      ArrowRight: hsv.h + step,
      ArrowUp: hsv.h + step,
      Home: 0,
      End: 360,
    }
    if (!(e.key in by)) return
    e.preventDefault()
    update({ h: clamp(Math.round(by[e.key]), 0, 360) })
  }

  /* Hex: typed digits show as they are; six valid ones apply right away, three apply on leaving. */
  const [draft, setDraft] = useState<string | null>(null)

  const applyHex = (digits: string) => {
    const n = normalizeHex(digits)
    if (!n) return
    const next = hexToHsv(n, latest.current)!
    latest.current = next
    setHsv(next)
    if (n !== hex) setValue(n)
  }

  const onHexChange = (raw: string) => {
    const digits = raw.replace(/[^0-9a-f]/gi, '').slice(0, 6).toUpperCase()
    setDraft(digits)
    if (digits.length === 6) applyHex(digits)
  }

  const cancelHex = useRef(false)

  const onHexBlur = () => {
    if (!cancelHex.current && draft?.length === 3) applyHex(draft)
    cancelHex.current = false
    setDraft(null)
  }

  const onHexKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') cancelHex.current = true
    if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
  }

  const color = hsvToHex(hsv)
  const pure = `hsl(${hsv.h} 100% 50%)`

  return (
    <div
      role="group"
      aria-label={label}
      aria-disabled={disabled || undefined}
      inert={disabled}
      className={cn(
        'w-64 select-none rounded-3xl bg-cui-raised p-2 shadow-[0_1px_4px_rgb(var(--cui-shadow-rgb)/0.05),0_8px_24px_-8px_rgb(var(--cui-shadow-rgb)/0.14)] ring-1 ring-cui-line',
        'aria-disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {/* Saturation runs left to right, brightness bottom to top. */}
      <div
        data-slot="area"
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
        onKeyDown={onAreaKeyDown}
        {...dragProps('area')}
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pure})` }}
        className={cn(
          'relative aspect-square cursor-pointer touch-none rounded-2xl outline-offset-2',
          edge,
          pointerFocus && 'outline-none',
          // While dragging, the thumb stands in for the cursor.
          dragging === 'area' && 'cursor-none',
        )}
      >
        <span
          className={cn(thumb, dragging === 'area' && 'scale-110')}
          style={{ left: along(hsv.s), top: along(1 - hsv.v), background: color }}
        />
      </div>

      <div className="px-2 pb-2 pt-3">
        <div className="mb-3 flex items-center justify-between text-[14px] leading-none">
          <span className="font-medium text-cui-fg">Hue</span>
          {/* The '#' stays put; only the six digits are typed. */}
          <label className="flex items-center tabular-nums text-cui-muted">
            <span aria-hidden>#</span>
            <input
              aria-label={`${label} hex`}
              value={draft ?? color.slice(1)}
              onChange={(e) => onHexChange(e.target.value)}
              onBlur={onHexBlur}
              onKeyDown={onHexKeyDown}
              maxLength={7}
              size={6}
              spellCheck={false}
              autoComplete="off"
              className="field-sizing-content select-text bg-transparent p-0 leading-none outline-none"
            />
          </label>
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Hue"
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(hsv.h)}
          aria-valuetext={`${Math.round(hsv.h)} degrees`}
          onKeyDown={onHueKeyDown}
          {...dragProps('hue')}
          style={{ background: hueTrack }}
          className={cn(
            'relative h-4 cursor-pointer touch-none rounded-full outline-offset-2',
            edge,
            pointerFocus && 'outline-none',
            dragging === 'hue' && 'cursor-none',
          )}
        >
          <span className={cn(thumb, 'top-1/2', dragging === 'hue' && 'scale-110')} style={{ left: along(hsv.h / 360), background: pure }} />
        </div>
      </div>
      {name && <input type="hidden" name={name} value={color} />}
    </div>
  )
}
