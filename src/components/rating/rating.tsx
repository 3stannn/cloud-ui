import { useId, useRef, useState, type KeyboardEvent, type Ref } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'
import { prefersReducedMotion } from '@/lib/motion'

// Each star is a round button the same heights as Button (24 / 32 / 48), with the star inside
// (16 / 24 / 32), so neighbouring stars sit 8 / 8 / 16 px apart. `glow` is the yellow glow's blur in px.
const sizes = {
  sm: { button: 'size-6', star: 'size-4', glow: 4 },
  md: { button: 'size-8', star: 'size-6', glow: 8 },
  lg: { button: 'size-12', star: 'size-8', glow: 12 },
} as const

// Filled stars: the theme's text color, or yellow with a glow around each. One yellow reads on light and dark
// alike, and a dark: variant would follow the page, not a light ThemeScope inside a dark one.
const colors = {
  neutral: 'text-cui-fg',
  yellow: 'text-yellow-400',
} as const

// Lucide "star", filled, with a round-joined stroke of the same color so its points come out soft.
const STAR =
  'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'
// Where the star's ink starts and ends across its 24px box, stroke included, so a fraction fills that much of what you see.
const INK = { left: 1.16, right: 22.84 }

const glide = 'cubic-bezier(0.22, 1, 0.36, 1)'

/**
 * Ms between stars in the ripple: 50 up to five stars, faster above, so a full ripple always takes 200 ms.
 * The same pace as the Twinkle sound's run, so each star pops with its note.
 */
const stagger = (max: number) => (max > 5 ? 200 / (max - 1) : 50)

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export interface RatingProps {
  /** Stars given, 0 to `max`; 0 is no rating. A read-only rating can be a fraction, e.g. 4.5. */
  value?: number
  defaultValue?: number
  /**
   * Called with the new number of stars when someone picks one, 0 when they clear it.
   * E.g. to play the rating's run: `playTwinkle({ stars })`.
   */
  onValueChange?: (value: number) => void
  /** How many stars. Default 5. */
  max?: number
  size?: keyof typeof sizes
  /** 'yellow' fills the stars yellow with a soft glow. Default 'neutral', the theme's text color. */
  color?: keyof typeof colors
  /** Picking the current star again clears the rating. Default true. */
  clearable?: boolean
  /** Only shows the rating, e.g. an average. A fraction fills part of a star. */
  readOnly?: boolean
  /** Accessible name, e.g. 'Rate this recipe'. Default 'Rating'. */
  label?: string
  /** Adds a hidden input so the value submits with a form. */
  name?: string
  disabled?: boolean
  className?: string
}

/**
 * A row of stars to rate something. Hovering previews a rating; picking one fills the row in a
 * ripple, star by star. One Tab stop: arrows step through, 1–9 jump, Home and End go to the ends,
 * Backspace clears. Read-only, it shows any rating, fractions included.
 */
export function Rating({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  max = 5,
  size = 'md',
  color = 'neutral',
  clearable = true,
  readOnly,
  label = 'Rating',
  name,
  disabled,
  className,
}: RatingProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const [hover, setHover] = useState<number | null>(null)
  // After a click clears the rating, the star under the pointer stays empty until the pointer leaves it.
  const held = useRef<number | null>(null)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const stars = useRef<(HTMLSpanElement | null)[]>([])
  const s = sizes[size]
  const count = Math.max(1, Math.round(max))
  const look = { className: s.star, color, glow: color === 'yellow' ? s.glow : 0 }

  if (readOnly) {
    const shown = clamp(value, 0, count)
    return (
      <div role="img" aria-label={`${Number(shown.toFixed(1))} out of ${count} stars`} className={cn('inline-flex items-center', className)}>
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={cn('grid shrink-0 place-items-center', s.button)}>
            <Star fill={clamp(shown - i, 0, 1)} {...look} />
          </span>
        ))}
      </div>
    )
  }

  const picked = clamp(Math.round(value), 0, count)
  const shown = hover ?? picked

  function ripple(next: number, from: number) {
    if (prefersReducedMotion()) return
    if (next === 0) {
      // Cleared: the star that was pressed settles back.
      stars.current[from - 1]?.animate([{ scale: 0.84 }, { scale: 1 }], { duration: 320, easing: 'cubic-bezier(0.34, 1.3, 0.5, 1)' })
      return
    }
    const step = stagger(count)
    for (let i = 0; i < next; i++) {
      stars.current[i]?.animate([{ scale: 1 }, { scale: 1.24, offset: 0.4 }, { scale: 0.94, offset: 0.7 }, { scale: 1 }], {
        duration: 420,
        delay: i * step,
        easing: glide,
      })
    }
  }

  function pick(next: number, from: number) {
    if (next === picked) return
    setValue(next)
    ripple(next, from)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    let next: number
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(count, picked + 1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(clearable ? 0 : 1, picked - 1)
    else if (e.key === 'Home') next = 1
    else if (e.key === 'End') next = count
    else if (clearable && (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0')) next = 0
    else if (/^[1-9]$/.test(e.key) && Number(e.key) <= count) next = Number(e.key)
    else return
    e.preventDefault()
    // The keyboard takes over from a pointer resting on the row.
    setHover(null)
    pick(next, picked)
    buttons.current[Math.max(1, next) - 1]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      onKeyDown={disabled ? undefined : onKeyDown}
      onPointerLeave={() => setHover(null)}
      className={cn('inline-flex items-center', disabled && 'pointer-events-none opacity-50', className)}
    >
      {Array.from({ length: count }, (_, i) => {
        const n = i + 1
        return (
          <button
            key={i}
            ref={(el) => {
              buttons.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={n === picked}
            aria-label={`${n} star${n === 1 ? '' : 's'}`}
            disabled={disabled}
            tabIndex={n === Math.max(1, picked) ? 0 : -1}
            onPointerEnter={() => held.current !== n && setHover(n)}
            onPointerLeave={() => {
              if (held.current === n) held.current = null
            }}
            onClick={() => {
              const next = clearable && n === picked ? 0 : n
              if (next === 0) {
                held.current = n
                setHover(null)
              }
              pick(next, n)
            }}
            className={cn(
              'grid shrink-0 cursor-pointer place-items-center rounded-full outline-offset-0',
              'transition-[scale] duration-300 ease-cui-spring hover:scale-110 active:scale-90 active:duration-100 active:ease-cui-glide',
              s.button,
            )}
          >
            <Star
              ref={(el) => {
                stars.current[i] = el
              }}
              fill={n <= shown ? 1 : 0}
              {...look}
            />
          </button>
        )
      })}
      {name && <input type="hidden" name={name} value={picked} />}
    </div>
  )
}

const ink = { fill: 'currentColor', stroke: 'currentColor', strokeWidth: 2, strokeLinejoin: 'round' } as const

interface StarProps {
  /** How much of the star is filled, 0–1, from the left. */
  fill: number
  color: keyof typeof colors
  /** Blur of the glow around the filled star in px, 0 for none. */
  glow: number
  className?: string
  ref?: Ref<HTMLSpanElement>
}

/**
 * One star: an empty one underneath, and the filled one stacked over it, cut to `fill`. Two layers,
 * so a glow comes only from the filled part.
 */
function Star({ fill, color, glow, className, ref }: StarProps) {
  // React's ids hold characters a url(#…) reference would need escaped, so keep only the safe ones.
  const clip = `rating-star${useId().replace(/[^\w-]/g, '')}`
  const partial = fill > 0 && fill < 1
  const layer = 'col-start-1 row-start-1 size-full overflow-visible'
  return (
    <span ref={ref} aria-hidden="true" className={cn('grid shrink-0', className)}>
      <svg viewBox="0 0 24 24" className={cn(layer, 'text-cui-line-strong')}>
        <path d={STAR} {...ink} />
      </svg>
      <svg
        viewBox="0 0 24 24"
        // The glow is the star's own color, softened.
        style={glow ? { filter: `drop-shadow(0 0 ${glow}px color-mix(in oklab, currentColor 55%, transparent))` } : undefined}
        className={cn(layer, colors[color], 'transition-opacity duration-150 ease-cui-glide', fill > 0 ? 'opacity-100' : 'opacity-0')}
      >
        {partial && (
          <clipPath id={clip}>
            <rect x={0} y={0} width={INK.left + (INK.right - INK.left) * fill} height={24} />
          </clipPath>
        )}
        <path d={STAR} {...ink} clipPath={partial ? `url(#${clip})` : undefined} />
      </svg>
    </span>
  )
}
