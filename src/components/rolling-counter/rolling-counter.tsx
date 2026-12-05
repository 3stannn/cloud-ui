import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

const fills = {
  soft: { track: 'bg-cui-fill text-cui-fg', button: 'bg-cui-fill hover:bg-cui-fill-hover' },
  solid: { track: 'bg-cui-primary text-cui-on-primary', button: 'bg-cui-on-primary/10 hover:bg-cui-on-primary/15' },
} as const

/** Space between the track's edge and the buttons. The buttons round at `corner` minus this, so the corners stay concentric. */
const INSET = 4

export interface RollingCounterProps {
  value?: number
  defaultValue?: number
  /** Called with the new value and which way it went: 1 up, −1 down. */
  onValueChange?: (value: number, direction: 1 | -1) => void
  min?: number
  max?: number
  step?: number
  fill?: keyof typeof fills
  /** A hairline around the track. */
  stroke?: boolean
  /** How far a digit overshoots as it lands, 0–100. Default 45. */
  bounce?: number
  /** Delay between neighbouring digits, in ms. The ones roll first. Default 45. */
  stagger?: number
  /** Motion blur on a rolling digit, 0–100. Default 50. */
  blur?: number
  /** Track radius in px. Default 16. */
  corner?: number
  /** Accessible name, e.g. 'Quantity'. */
  label?: string
  disabled?: boolean
  className?: string
}

/**
 * A number with − and + either side. Each digit rolls on its own: up when the value rises,
 * down when it falls, ones first and the rest just after, with a little blur and bounce.
 * Hold a button to keep counting.
 */
export function RollingCounter({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  min = 0,
  max = 999,
  step = 1,
  fill = 'soft',
  stroke = false,
  bounce = 45,
  stagger = 45,
  blur = 50,
  corner = 16,
  label = 'Count',
  disabled,
  className,
}: RollingCounterProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue })

  // Which way the last change went, kept alongside the value it led to.
  const [last, setLast] = useState({ value, direction: 1 as 1 | -1 })
  if (last.value !== value) setLast({ value, direction: value > last.value ? 1 : -1 })

  // Digits that appear after the first render (9 → 10) roll in; the first ones just sit there.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  // Read through a ref so a held button keeps counting from the newest value.
  const latest = useRef(value)
  latest.current = value

  const change = (direction: 1 | -1) => {
    const prev = latest.current
    const next = Math.min(max, Math.max(min, prev + step * direction))
    if (next === prev) return
    latest.current = next
    setValue(next)
    onValueChange?.(next, direction)
  }

  // Press and hold: one step now, then repeat after a pause, getting quicker.
  const hold = useRef(0)
  const stopHold = () => window.clearTimeout(hold.current)
  useEffect(() => stopHold, [])
  const startHold = (direction: 1 | -1) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    change(direction)
    let delay = 400
    const tick = () => {
      const before = latest.current
      change(direction)
      if (latest.current === before) return // hit min or max
      delay = Math.max(48, delay * 0.8)
      hold.current = window.setTimeout(tick, delay)
    }
    hold.current = window.setTimeout(tick, delay)
  }
  // Pointers step on press, so a click only counts when it came from the keyboard (Enter or Space).
  const keyStep = (direction: 1 | -1) => (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0) change(direction)
  }

  const digits = String(Math.abs(value)).split('').map(Number)
  const motion = { direction: last.direction, bounce, stagger, blur }
  const f = fills[fill]
  const style = { '--r': `${corner}px`, '--ri': `${Math.max(4, corner - INSET)}px` } as CSSProperties

  return (
    <div
      role="group"
      aria-label={label}
      style={style}
      className={cn(
        'inline-flex select-none items-center rounded-(--r) p-1',
        f.track,
        stroke && 'shadow-[inset_0_0_0_1px_var(--cui-line-strong)]',
        disabled && 'pointer-events-none opacity-50',
        className,
      )}
    >
      <Step label="Decrease" disabled={disabled || value <= min} className={f.button} onPress={startHold(-1)} onRelease={stopHold} onClick={keyStep(-1)}>
        <path d="M5 12h14" />
      </Step>

      {/* The digits roll through a fade at the top and bottom edges. */}
      <output
        aria-live="polite"
        aria-label={`${label}: ${value}`}
        className="flex h-8 min-w-8 items-center justify-center overflow-hidden px-3 text-[24px] font-medium leading-none tracking-[-0.02em] tabular-nums"
        style={{ maskImage: 'linear-gradient(transparent, #000 22%, #000 78%, transparent)' }}
      >
        {value < 0 && <span aria-hidden>−</span>}
        {digits.map((d, i) => {
          const place = digits.length - 1 - i
          return <Digit key={place} digit={d} place={place} appear={mounted} {...motion} />
        })}
      </output>

      <Step label="Increase" disabled={disabled || value >= max} className={f.button} onPress={startHold(1)} onRelease={stopHold} onClick={keyStep(1)}>
        <path d="M12 5v14M5 12h14" />
      </Step>
    </div>
  )
}

interface StepProps {
  label: string
  disabled?: boolean
  className: string
  onPress: (e: PointerEvent<HTMLButtonElement>) => void
  onRelease: () => void
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
  children: ReactNode
}

function Step({ label, disabled, className, onPress, onRelease, onClick, children }: StepProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={onPress}
      onPointerUp={onRelease}
      onPointerLeave={onRelease}
      onPointerCancel={onRelease}
      onClick={onClick}
      className={cn(
        'grid size-8 shrink-0 cursor-pointer place-items-center rounded-(--ri)',
        'transition-[background-color,scale,opacity] duration-300 ease-cui-spring active:scale-[0.92] active:duration-100 active:ease-cui-glide',
        'disabled:cursor-default disabled:opacity-40',
        className,
      )}
    >
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {children}
      </svg>
    </button>
  )
}

interface DigitProps {
  digit: number
  /** 0 for the ones, 1 for the tens, and so on. Sets how long it waits to roll. */
  place: number
  /** Roll in on mount, for a digit that wasn't there before. */
  appear: boolean
  direction: 1 | -1
  bounce: number
  stagger: number
  blur: number
}

/** One digit. When it changes, the old one rolls out and the new one rolls in behind it. */
function Digit({ digit, place, appear, direction, bounce, stagger, blur }: DigitProps) {
  const [state, setState] = useState({ digit, prev: appear ? null : digit })
  if (state.digit !== digit) setState({ digit, prev: state.digit })

  const inRef = useRef<HTMLSpanElement>(null)
  const outRef = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    if (state.prev === digit) return
    const incoming = inRef.current
    const outgoing = outRef.current
    if (!incoming || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const b = Math.min(100, Math.max(0, bounce)) / 100
    const px = (Math.min(100, Math.max(0, blur)) / 100) * 8 // up to 8px
    const timing = {
      duration: 420 + b * 180,
      delay: place * Math.max(0, stagger),
      // Overshoot grows with bounce; at 0 it just glides in.
      easing: `cubic-bezier(0.34, ${1 + b * 0.9}, 0.64, 1)`,
      fill: 'backwards' as const,
    }
    const from = `${direction * 100}%`
    const to = `${-direction * 100}%`

    incoming.getAnimations().forEach((a) => a.cancel())
    incoming.animate(
      [
        { transform: `translateY(${from})`, filter: `blur(${px}px)`, opacity: 0 },
        { transform: 'translateY(0)', filter: 'blur(0px)', opacity: 1 },
      ],
      timing,
    )
    if (outgoing) {
      outgoing.getAnimations().forEach((a) => a.cancel())
      outgoing.animate(
        [
          { transform: 'translateY(0)', filter: 'blur(0px)', opacity: 1 },
          { transform: `translateY(${to})`, filter: `blur(${px}px)`, opacity: 0 },
        ],
        { ...timing, duration: timing.duration * 0.6, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'both' },
      )
    }
  }, [digit, state.prev, place, direction, bounce, stagger, blur])

  return (
    <span className="relative inline-block">
      <span ref={inRef} className="inline-block">
        {digit}
      </span>
      {state.prev !== null && state.prev !== digit && (
        <span ref={outRef} aria-hidden className="absolute inset-0 opacity-0">
          {state.prev}
        </span>
      )}
    </span>
  )
}
