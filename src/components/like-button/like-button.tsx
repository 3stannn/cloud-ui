import { useRef, type ComponentProps, type ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'
import { prefersReducedMotion } from '@/lib/motion'

// Icon only: a circle. With a label or count: a pill the same heights as Button.
// Both are fully round, so the ring that pops out of the heart stays concentric with the button.
const sizes = {
  sm: { icon: 'size-6', pill: 'h-6 gap-1 px-2 text-[12px]', heart: 'size-4' },
  md: { icon: 'size-8', pill: 'h-8 gap-2 px-3 text-[12px]', heart: 'size-4' },
  lg: { icon: 'size-12', pill: 'h-12 gap-2 px-6 text-[16px]', heart: 'size-4' },
} as const

// Lucide "heart".
const HEART = 'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5'

const glide = 'cubic-bezier(0.22, 1, 0.36, 1)'

export interface LikeButtonProps extends Omit<ComponentProps<'button'>, 'value' | 'defaultValue' | 'onChange'> {
  liked?: boolean
  defaultLiked?: boolean
  onLikedChange?: (liked: boolean) => void
  size?: keyof typeof sizes
  /** Likes from everyone else. Shown beside the heart; the button adds one while liked. */
  count?: number
  /** Text beside the heart, e.g. "Like". Without it or a count, pass aria-label. */
  children?: ReactNode
}

/**
 * A heart that toggles like on and off. Liking fills it and pops it out with a fading ring;
 * unliking lets it settle back. Add a label, a count, or both, and it becomes a pill.
 */
export function LikeButton({
  liked: likedProp,
  defaultLiked = false,
  onLikedChange,
  size = 'md',
  count,
  children,
  disabled,
  className,
  onClick,
  ...props
}: LikeButtonProps) {
  const [liked, setLiked] = useControllableState({ value: likedProp, defaultValue: defaultLiked, onChange: onLikedChange })
  const heart = useRef<SVGSVGElement>(null)
  const ring = useRef<HTMLSpanElement>(null)
  const number = useRef<HTMLSpanElement>(null)
  const s = sizes[size]
  const hasCount = typeof count === 'number'
  const pill = children != null || hasCount

  function animate(next: boolean) {
    if (prefersReducedMotion()) return
    if (next) {
      heart.current?.animate([{ scale: 0.6 }, { scale: 1.24, offset: 0.4 }, { scale: 0.94, offset: 0.7 }, { scale: 1 }], { duration: 480, easing: glide })
      ring.current?.animate([{ scale: 0.4, opacity: 0.5 }, { scale: pill ? 1.12 : 1.4, opacity: 0 }], { duration: 480, easing: glide })
    } else {
      heart.current?.animate([{ scale: 0.84 }, { scale: 1 }], { duration: 320, easing: 'cubic-bezier(0.34, 1.3, 0.5, 1)' })
    }
    // The count rolls in from below going up, from above going down.
    number.current?.animate([{ translate: `0 ${next ? 8 : -8}px`, opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 320, easing: glide })
  }

  return (
    <button
      type="button"
      aria-pressed={liked}
      data-liked={liked || undefined}
      disabled={disabled}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented) return
        setLiked(!liked)
        animate(!liked)
      }}
      className={cn(
        'group relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-full font-medium leading-none',
        'transition-[background-color,color,scale] duration-300 ease-cui-spring active:scale-95 active:duration-100 active:ease-cui-glide',
        pill ? 'bg-cui-fill text-cui-fg-2 hover:bg-cui-fill-hover hover:text-cui-fg' : 'text-cui-muted hover:bg-cui-fill hover:text-cui-fg active:scale-90',
        'data-liked:text-cui-fg',
        'disabled:pointer-events-none disabled:opacity-50',
        pill ? s.pill : s.icon,
        className,
      )}
      {...props}
    >
      {/* The heart and its ring turn red when liked (each theme's --cui-danger red); the label and count stay neutral. */}
      <span ref={ring} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border-2 border-cui-danger opacity-0" />
      <svg
        ref={heart}
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="currentColor"
        fillOpacity={liked ? 1 : 0}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn('shrink-0 transition-[fill-opacity,color] duration-200 ease-cui-glide group-data-liked:text-cui-danger', s.heart)}
      >
        <path d={HEART} />
      </svg>
      {children != null && <span>{children}</span>}
      {hasCount && (
        <span ref={number} className="tabular-nums">
          {(count + (liked ? 1 : 0)).toLocaleString()}
        </span>
      )}
    </button>
  )
}
