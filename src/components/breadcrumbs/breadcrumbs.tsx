import { Fragment, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface BreadcrumbItem {
  label: ReactNode
  /** Where the crumb goes. Left off, the crumb is a button (give it onClick) or plain text. */
  href?: string
  /** Runs on click, e.g. to route with your router (call e.preventDefault() to stop the link). */
  onClick?: (e: MouseEvent<HTMLElement>) => void
  /** Shown before the label, e.g. a home icon. Give the crumb a label anyway: it becomes its name. */
  icon?: ReactNode
  /** Show only the icon; the label is kept for screen readers. */
  iconOnly?: boolean
}

// plain: text links, no backgrounds.
// ghost: each crumb gets a gray pill on hover.
// soft: the trail sits in a filled track; the current page is a raised pill, 4px in (radius = track − 4).

const sizes = {
  sm: { item: 'h-6 gap-1 text-[12px]', pad: 'px-2', pill: 'rounded-lg', track: 'rounded-xl', icon: 12 },
  md: { item: 'h-8 gap-2 text-[12px]', pad: 'px-3', pill: 'rounded-lg', track: 'rounded-xl', icon: 16 },
  lg: { item: 'h-12 gap-2 text-[16px]', pad: 'px-4', pill: 'rounded-xl', track: 'rounded-2xl', icon: 16 },
} as const

const separators = {
  chevron: <path d="m9 18 6-6-6-6" />,
  slash: <path d="M16 4 8 20" />,
  dot: <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />,
} as const

export interface BreadcrumbsProps {
  /** The trail, from the top level down. The last one is the current page. */
  items: readonly BreadcrumbItem[]
  variant?: 'plain' | 'ghost' | 'soft'
  size?: keyof typeof sizes
  separator?: keyof typeof separators
  /**
   * Past this many crumbs, the middle ones fold into a "…" button that opens the full trail.
   * The first crumb and the last (maxItems − 1) stay. Left off, every crumb shows.
   */
  maxItems?: number
  /** Accessible name for the nav. */
  label?: string
  className?: string
}

function Separator({ shape, size, className }: { shape: keyof typeof separators; size: number; className?: string }) {
  return (
    <li role="presentation" aria-hidden="true" className={cn('inline-flex shrink-0 items-center text-cui-muted/60', className)}>
      <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {separators[shape]}
      </svg>
    </li>
  )
}

/**
 * Where you are and how you got there. Every crumb but the last links back up; the last is the
 * current page. Long trails fold their middle into a "…" that opens it again.
 */
export function Breadcrumbs({
  items,
  variant = 'plain',
  size = 'md',
  separator = 'chevron',
  maxItems,
  label = 'Breadcrumb',
  className,
}: BreadcrumbsProps) {
  const [expanded, setExpanded] = useState(false)
  const s = sizes[size]
  const plain = variant === 'plain'
  const soft = variant === 'soft'

  const folds = !expanded && maxItems != null && maxItems >= 2 && items.length > maxItems
  const tail = folds ? items.length - (maxItems - 1) : 1
  const hidden = folds ? items.slice(1, tail) : []
  const shown = folds ? [items[0], ...items.slice(tail)] : items
  // Index (in `shown`) the "…" goes after: just past the first crumb.
  const foldAt = folds ? 0 : -1
  // Opening the fold fades in the crumbs that were hidden.
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set())
  // The "…" goes away once pressed, so focus moves on to the first crumb it brought back.
  const listRef = useRef<HTMLOListElement>(null)
  const focusRevealed = useRef(false)
  useEffect(() => {
    if (!focusRevealed.current) return
    focusRevealed.current = false
    listRef.current?.querySelector<HTMLElement>('[data-revealed] :is(a, button)')?.focus()
  }, [expanded])

  const base = cn(
    'inline-flex shrink-0 select-none items-center whitespace-nowrap font-medium leading-none',
    'transition-[color,background-color,scale] duration-200',
    s.item,
    !plain && [s.pad, s.pill],
  )
  const link = cn(
    base,
    'cursor-pointer text-cui-muted hover:text-cui-fg',
    !plain && 'active:scale-[0.96] active:duration-100',
    !plain && 'hover:bg-cui-fill',
  )

  // An icon-only crumb with a pill is a square, like an icon button.
  const square = (item: BreadcrumbItem) => !plain && item.iconOnly && item.icon && 'aspect-square justify-center px-0'

  const content = (item: BreadcrumbItem) => (
    <>
      {item.icon && (
        <span aria-hidden="true" className="inline-flex shrink-0 items-center">
          {item.icon}
        </span>
      )}
      <span className={cn(item.iconOnly && item.icon && 'sr-only')}>{item.label}</span>
    </>
  )

  return (
    <nav aria-label={label} className={className}>
      <ol ref={listRef} className={cn('flex flex-wrap items-center', plain ? 'gap-2' : 'gap-1', soft && ['w-fit bg-cui-fill p-1', s.track])}>
        {shown.map((item, i) => {
          const last = i === shown.length - 1
          const index = folds && i > 0 ? tail + i - 1 : i
          const fade = revealed.has(index) ? 'animate-cui-fade-up' : undefined
          return (
            <Fragment key={index}>
              <li data-revealed={fade ? '' : undefined} className={cn('inline-flex min-w-0', fade)}>
                {last ? (
                  <span aria-current="page" className={cn(base, 'text-cui-fg', soft && 'bg-cui-raised shadow-cui-pill')}>
                    {content(item)}
                  </span>
                ) : item.href != null ? (
                  <a href={item.href} onClick={item.onClick} className={cn(link, square(item))}>
                    {content(item)}
                  </a>
                ) : item.onClick ? (
                  <button type="button" onClick={item.onClick} className={cn(link, square(item))}>
                    {content(item)}
                  </button>
                ) : (
                  <span className={cn(base, 'text-cui-muted')}>{content(item)}</span>
                )}
              </li>

              {!last && <Separator shape={separator} size={s.icon} className={fade} />}

              {i === foldAt && (
                <>
                  <li className="inline-flex">
                    <button
                      type="button"
                      aria-label={`Show ${hidden.length} more`}
                      onClick={() => {
                        setRevealed(new Set(hidden.map((_, h) => h + 1)))
                        setExpanded(true)
                        focusRevealed.current = true
                      }}
                      className={cn(link, plain && 'px-1')}
                    >
                      <svg viewBox="0 0 24 24" width={16} height={16} fill="currentColor" aria-hidden="true">
                        <circle cx="5" cy="12" r="1.5" />
                        <circle cx="12" cy="12" r="1.5" />
                        <circle cx="19" cy="12" r="1.5" />
                      </svg>
                    </button>
                  </li>
                  <Separator shape={separator} size={s.icon} />
                </>
              )}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
