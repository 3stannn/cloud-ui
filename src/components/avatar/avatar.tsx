import { Children, isValidElement, useState, type ComponentProps, type ReactElement } from 'react'
import { cn } from '@/lib/cn'

const sizes = {
  sm: { box: 'size-6', rounded: 'rounded-lg', text: 'text-[12px]', icon: 16, overlap: '-ml-1' },
  md: { box: 'size-8', rounded: 'rounded-lg', text: 'text-[12px]', icon: 16, overlap: '-ml-2' },
  lg: { box: 'size-12', rounded: 'rounded-xl', text: 'text-[16px]', icon: 16, overlap: '-ml-3' },
} as const

type Size = keyof typeof sizes

export interface AvatarProps extends Omit<ComponentProps<'span'>, 'children'> {
  src?: string
  /** The person's name: the image's alt text, and initials when there's no image. */
  name?: string
  size?: Size
  shape?: 'circle' | 'rounded'
}

/** First letter of the first and last word: "Ada Lovelace" → "AL". */
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ''
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

/**
 * A person's picture. Falls back to their initials while the image loads or if it fails,
 * and to a person outline with no name.
 */
export function Avatar({ src, name, size = 'md', shape = 'circle', className, ...props }: AvatarProps) {
  const [failed, setFailed] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<string | null>(null)
  const s = sizes[size]
  const showImage = src && failed !== src
  const text = name ? initials(name) : ''

  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden bg-cui-soft font-semibold leading-none text-cui-fg-2',
        s.box,
        s.text,
        shape === 'circle' ? 'rounded-full' : s.rounded,
        className,
      )}
      {...props}
    >
      {(!showImage || loaded !== src) &&
        (text ? (
          <span aria-hidden="true">{text}</span>
        ) : (
          <svg viewBox="0 0 24 24" width={s.icon} height={s.icon} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
            <path d="M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0" />
          </svg>
        ))}
      {showImage && (
        <img
          src={src}
          alt=""
          onLoad={() => setLoaded(src)}
          onError={() => setFailed(src)}
          className={cn('absolute inset-0 size-full object-cover transition-opacity duration-300 ease-cui-glide', loaded === src ? 'opacity-100' : 'opacity-0')}
        />
      )}
    </span>
  )
}

export interface AvatarGroupProps extends ComponentProps<'div'> {
  /** Show this many, then a "+3" for the rest. */
  max?: number
  size?: Size
  shape?: AvatarProps['shape']
}

/**
 * Avatars in an overlapping row, each ringed in the page color so the edges read.
 * Hovering one lifts it a little.
 */
export function AvatarGroup({ max = 4, size = 'md', shape = 'circle', className, children, ...props }: AvatarGroupProps) {
  const all = Children.toArray(children).filter(isValidElement) as ReactElement<AvatarProps>[]
  const shown = all.slice(0, max)
  const rest = all.length - shown.length
  const s = sizes[size]
  const ring = 'ring-2 ring-cui-canvas transition-[translate] duration-300 ease-cui-spring hover:-translate-y-1'

  return (
    <div role="group" className={cn('flex items-center', className)} {...props}>
      {shown.map((child, i) => (
        <Avatar key={child.key ?? i} {...child.props} size={size} shape={shape} className={cn(ring, i > 0 && s.overlap, child.props.className)} />
      ))}
      {rest > 0 && (
        <span
          aria-label={`${rest} more`}
          className={cn(
            'relative inline-flex shrink-0 items-center justify-center bg-cui-soft font-semibold leading-none text-cui-fg-2',
            ring,
            s.box,
            s.text,
            s.overlap,
            shape === 'circle' ? 'rounded-full' : s.rounded,
          )}
        >
          +{rest}
        </span>
      )}
    </div>
  )
}
