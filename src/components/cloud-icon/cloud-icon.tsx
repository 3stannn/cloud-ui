import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentProps } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'
import { prefersReducedMotion } from '@/lib/motion'
import { playSquish } from '@/sounds/squish/squish'
import { STROKE, frameAt, partsAtRest, solidAtRest, widths, type CloudIconShape } from './shapes'

// The set, glyph() and cloudIconSvg() live in shapes.ts (no React, so server components can use them).
export { cloudIcons, cloudIconSvg, glyph, type CloudIconShape, type CloudIconSvgOptions } from './shapes'

const noSubscribe = () => () => {}

/**
 * False on a server render and while hydrating it, true otherwise. The solid look needs a canvas, so
 * it waits for this: the first browser render then matches the server's HTML (no hydration error),
 * and a page rendered only in the browser draws it straight away.
 */
function useCanDraw() {
  return useSyncExternalStore(noSubscribe, () => true, () => false)
}

// A slightly bouncy spring: settles in about 400 ms, overshooting by a few percent.
const STIFFNESS = 340
const DAMPING = 22

/* ───────── Glyph ───────── */

export interface CloudGlyphProps extends Omit<ComponentProps<'svg'>, 'children'> {
  /** The shape to draw: a pair from `cloudIcons`, your own pair, or one icon made with `glyph(...)`. */
  icon: CloudIconShape
  /** Shows `to` when true, `from` when false, morphing between them on a spring. */
  on?: boolean
  /** Width and height in px. Leave it out to size it with className. */
  size?: number
}

/**
 * The drawing on its own, without a button: for icons inside your own buttons, links and labels.
 * Decorative by default (aria-hidden); the control around it carries the name.
 */
export function CloudGlyph({ icon, on = false, size, className, ...props }: CloudGlyphProps) {
  const svg = useRef<SVGSVGElement>(null)
  const maskId = `cloud-icon-${useId().replace(/[^\w-]/g, '')}`
  // Where the morph is (0 off, 1 on) and how fast it is moving, kept across renders.
  const spring = useRef({ t: on ? 1 : 0, v: 0, frame: 0, key: '' })
  // True only while the morph plays. At rest the icon is drawn from its own paths, a few short ones;
  // the morph's evenly sampled outlines, three per part, are built only for as long as it moves.
  const [moving, setMoving] = useState(false)
  const canDraw = useCanDraw()
  const key = `${icon.from.join()}|${icon.to.join()}`

  // A layout effect, so the morph's paths are in place before the frame that first moves them.
  useLayoutEffect(() => {
    const sp = spring.current
    const target = on ? 1 : 0
    // Drawn straight onto the paths each frame, without re-rendering. Each part has three paths:
    // what it cuts from the filled shapes (in the mask), its fill, and its line or badge on top.
    const draw = () => {
      const paths = svg.current?.querySelectorAll('path')
      const frame = frameAt(icon, sp.t)
      if (!paths || paths.length !== 3 * frame.length) return
      frame.forEach(({ d, look }, i) => {
        const w = widths(look, STROKE)
        const [cut, fill, line] = [paths[i], paths[frame.length + i], paths[2 * frame.length + i]]
        cut?.setAttribute('d', d)
        cut?.setAttribute('fill-opacity', String(look.hole))
        cut?.setAttribute('stroke-width', String(w.cut))
        fill?.setAttribute('d', d)
        fill?.setAttribute('fill-opacity', String(look.fill))
        fill?.setAttribute('stroke-width', String(w.fill))
        line?.setAttribute('d', d)
        line?.setAttribute('fill-opacity', String(look.badge))
        line?.setAttribute('stroke-width', String(w.line))
      })
    }
    // A new icon, or no motion wanted: jump straight there, drawn at rest.
    if (sp.key !== '' && (sp.key !== key || prefersReducedMotion())) {
      cancelAnimationFrame(sp.frame)
      Object.assign(sp, { t: target, v: 0, key })
      setMoving(false)
      return
    }
    sp.key = key
    if (sp.t === target && sp.v === 0) return

    setMoving(true)
    svg.current?.animate([{ scale: 0.86 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' })
    cancelAnimationFrame(sp.frame)
    let last = performance.now()
    const step = (now: number) => {
      // Small fixed steps keep the spring steady however long a frame takes.
      let dt = Math.min((now - last) / 1000, 0.05)
      last = now
      while (dt > 0) {
        const h = Math.min(dt, 1 / 240)
        sp.v += (STIFFNESS * (target - sp.t) - DAMPING * sp.v) * h
        sp.t += sp.v * h
        dt -= h
      }
      if (Math.abs(target - sp.t) < 0.001 && Math.abs(sp.v) < 0.01) {
        // Settled: back to the light drawing, at the end it came to.
        sp.t = target
        sp.v = 0
        setMoving(false)
        return
      }
      sp.frame = requestAnimationFrame(step)
      draw()
    }
    sp.frame = requestAnimationFrame(step)
    // `key` covers the icon, which is all frameAt reads.
  }, [on, key])

  useEffect(() => () => cancelAnimationFrame(spring.current.frame), [])

  const round = { strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  const svgProps = {
    ref: svg,
    'aria-hidden': true,
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    className: cn('shrink-0 overflow-visible', className),
    ...props,
  }

  if (!moving) {
    // At rest: each part once, in the one place it shows. Parts left out of the look draw nothing.
    const stroke = STROKE
    const paths = on ? icon.to : icon.from
    // One clean path, its pieces set apart and rounded off.
    const solid = canDraw ? solidAtRest(paths) : undefined
    if (solid !== undefined)
      return (
        <svg {...svgProps}>
          <path d={solid} fill="currentColor" />
        </svg>
      )
    const parts = partsAtRest(paths)
    const cuts = parts.filter((p) => widths(p.look, stroke).cut > 0)
    const fills = parts.filter((p) => p.look.fill > 0)
    const lines = parts.filter((p) => p.look.line + p.look.badge > 0)
    return (
      <svg {...svgProps}>
        {cuts.length > 0 && (
          // White keeps, black cuts.
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
            <rect x="-4" y="-4" width="32" height="32" fill="white" />
            {cuts.map(({ d, look }, i) => (
              <path key={i} d={d} fill="black" fillOpacity={look.hole} stroke="black" strokeWidth={widths(look, stroke).cut} {...round} />
            ))}
          </mask>
        )}
        {fills.length > 0 && (
          <g mask={cuts.length > 0 ? `url(#${maskId})` : undefined}>
            {fills.map(({ d }, i) => (
              <path key={i} d={d} fill="currentColor" stroke="currentColor" strokeWidth={stroke} {...round} />
            ))}
          </g>
        )}
        {lines.map(({ d, look }, i) => (
          <path key={i} d={d} fill={look.badge ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={stroke} {...round} />
        ))}
      </svg>
    )
  }

  const frame = frameAt(icon, spring.current.t)
  const stroke = STROKE

  return (
    <svg {...svgProps}>
      {/* White keeps, black cuts: parts inside a filled shape, and the gap around a line or badge that crosses one. */}
      <mask id={maskId} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
        <rect x="-4" y="-4" width="32" height="32" fill="white" />
        {frame.map(({ d, look }, i) => (
          <path key={i} d={d} fill="black" fillOpacity={look.hole} stroke="black" strokeWidth={widths(look, stroke).cut} {...round} />
        ))}
      </mask>
      <g mask={`url(#${maskId})`}>
        {frame.map(({ d, look }, i) => (
          <path key={i} d={d} fill="currentColor" fillOpacity={look.fill} stroke="currentColor" strokeWidth={widths(look, stroke).fill} {...round} />
        ))}
      </g>
      <g>
        {frame.map(({ d, look }, i) => (
          <path key={i} d={d} fill="currentColor" fillOpacity={look.badge} stroke="currentColor" strokeWidth={widths(look, stroke).line} {...round} />
        ))}
      </g>
    </svg>
  )
}

/* ───────── Component ───────── */

const sizes = {
  sm: { button: 'size-6', icon: 'size-4' },
  md: { button: 'size-8', icon: 'size-4' },
  lg: { button: 'size-12', icon: 'size-4' },
} as const

export interface CloudIconProps extends Omit<ComponentProps<'button'>, 'children' | 'onChange'> {
  /** The two states to morph between, e.g. `cloudIcons.play`, or your own. */
  icon: CloudIconShape
  /** On shows `to`, off shows `from`. */
  pressed?: boolean
  defaultPressed?: boolean
  onPressedChange?: (pressed: boolean) => void
  size?: keyof typeof sizes
  /**
   * Plays the Squish sound as it toggles: bending up as it turns on, down and a little lower as it
   * turns off. Default true; pass false to keep it silent.
   */
  sound?: boolean
}

/**
 * An icon button that toggles between two related icons, like play and pause or lock and
 * unlock, morphing one shape into the other on a spring, with a squish you can hear.
 * Name it with `aria-label`.
 */
export function CloudIcon({
  icon,
  pressed: pressedProp,
  defaultPressed = false,
  onPressedChange,
  size = 'md',
  sound = true,
  disabled,
  className,
  onClick,
  ...props
}: CloudIconProps) {
  const [pressed, setPressed] = useControllableState({ value: pressedProp, defaultValue: defaultPressed, onChange: onPressedChange })
  const s = sizes[size]

  return (
    <button
      type="button"
      aria-pressed={pressed}
      data-pressed={pressed || undefined}
      disabled={disabled}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented) return
        if (sound) playSquish(pressed ? { bend: -3, pitch: -2 } : undefined, e.currentTarget)
        setPressed(!pressed)
      }}
      className={cn(
        'inline-flex shrink-0 cursor-pointer select-none items-center justify-center rounded-full text-cui-fg',
        'transition-[background-color,scale] duration-300 ease-cui-spring hover:bg-cui-fill active:scale-90 active:duration-100 active:ease-cui-glide',
        'disabled:pointer-events-none disabled:opacity-50',
        s.button,
        className,
      )}
      {...props}
    >
      <CloudGlyph icon={icon} on={pressed} className={s.icon} />
    </button>
  )
}
