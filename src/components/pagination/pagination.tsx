import { useControllableState } from '@/hooks/use-controllable-state'
import { useIndicator } from '@/hooks/use-indicator'
import { cn } from '@/lib/cn'

// ghost: pages float; the current one is a solid pill (inverted text).
// soft: pages sit in a filled track; the current one is a raised pill, 4px in (radius = track − 4).
const sizes = {
  sm: { item: 'size-6 text-[12px]', ghost: 'rounded-lg', track: 'rounded-xl', pill: 'rounded-lg', icon: 16 },
  md: { item: 'size-8 text-[12px]', ghost: 'rounded-lg', track: 'rounded-xl', pill: 'rounded-lg', icon: 16 },
  lg: { item: 'size-12 text-[16px]', ghost: 'rounded-xl', track: 'rounded-2xl', pill: 'rounded-xl', icon: 16 },
} as const

type Item = number | 'gap-start' | 'gap-end'

/** The page numbers to show: the first and last `boundaries`, `siblings` either side of the current one, and gaps. The row keeps the same length on every page. */
export function paginationRange(total: number, page: number, siblings = 1, boundaries = 1): Item[] {
  const span = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i)
  if (siblings * 2 + 3 + boundaries * 2 >= total) return span(1, total)

  const left = Math.max(page - siblings, boundaries)
  const right = Math.min(page + siblings, total - boundaries)
  const gapStart = left > boundaries + 2
  const gapEnd = right < total - (boundaries + 1)

  if (!gapStart && gapEnd) return [...span(1, siblings * 2 + boundaries + 2), 'gap-end', ...span(total - boundaries + 1, total)]
  if (gapStart && !gapEnd) return [...span(1, boundaries), 'gap-start', ...span(total - (boundaries + 1 + siblings * 2), total)]
  return [...span(1, boundaries), 'gap-start', ...span(left, right), 'gap-end', ...span(total - boundaries + 1, total)]
}

export interface PaginationProps {
  /** Number of pages. */
  total: number
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  /** Pages shown either side of the current one. */
  siblings?: number
  /** Pages always shown at each end. */
  boundaries?: number
  variant?: 'ghost' | 'soft'
  size?: keyof typeof sizes
  /** Previous and next arrows at the ends. */
  controls?: boolean
  /** Accessible name, e.g. 'Search results pages'. */
  label?: string
  className?: string
}

function Chevron({ dir, size }: { dir: -1 | 1; size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={dir < 0 ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
    </svg>
  )
}

/** Move through pages of results. The current-page pill glides to each new page. */
export function Pagination({
  total,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  siblings = 1,
  boundaries = 1,
  variant = 'ghost',
  size = 'md',
  controls = true,
  label = 'Pages',
  className,
}: PaginationProps) {
  const [page, setPage] = useControllableState({ value: pageProp, defaultValue: defaultPage, onChange: onPageChange })
  // On a style or size switch the pill's colour swaps at once, so the numbers' text colour must too
  // (a fade would flash white-on-white or dark-on-dark).
  const { containerRef, rect, animate, snapping } = useIndicator<HTMLDivElement>(String(page), `${variant}-${size}`)
  const s = sizes[size]
  const soft = variant === 'soft'
  const go = (p: number) => setPage(Math.min(total, Math.max(1, p)))
  const radius = soft ? s.pill : s.ghost

  const base = cn(
    'relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center font-medium leading-none tabular-nums',
    'transition-[color,background-color,scale] duration-200 active:scale-[0.92] active:duration-100',
    'disabled:pointer-events-none disabled:opacity-40',
    s.item,
    radius,
  )

  return (
    <nav aria-label={label} className={className}>
      <div ref={containerRef} className={cn('relative flex items-center gap-1', soft && ['bg-cui-fill p-1', s.track], snapping && '*:transition-none!')}>
        <span
          aria-hidden="true"
          data-keep-motion=""
          className={cn('absolute left-0 top-0', radius, soft ? 'bg-cui-raised shadow-cui-pill' : 'bg-cui-primary', animate && 'transition-[translate] duration-400 ease-cui-spring')}
          style={rect ? { width: rect.width, height: rect.height, translate: `${rect.x}px ${rect.y}px` } : { opacity: 0 }}
        />

        {controls && (
          <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => go(page - 1)} className={cn(base, 'text-cui-fg-2 hover:bg-cui-fill hover:text-cui-fg')}>
            <Chevron dir={-1} size={s.icon} />
          </button>
        )}

        {paginationRange(total, page, siblings, boundaries).map((item) =>
          typeof item === 'number' ? (
            <button
              key={item}
              type="button"
              data-indicator-key={String(item)}
              aria-current={item === page ? 'page' : undefined}
              aria-label={`Page ${item}`}
              onClick={() => go(item)}
              className={cn(
                base,
                item === page ? (soft ? 'text-cui-fg' : 'text-cui-on-primary') : cn('text-cui-muted hover:text-cui-fg', !soft && 'hover:bg-cui-fill'),
              )}
            >
              {item}
            </button>
          ) : (
            <span key={item} aria-hidden="true" className={cn('inline-flex items-center justify-center text-cui-muted', s.item)}>
              <svg viewBox="0 0 24 24" width={s.icon} height={s.icon} fill="currentColor">
                <circle cx="5" cy="12" r="1.5" />
                <circle cx="12" cy="12" r="1.5" />
                <circle cx="19" cy="12" r="1.5" />
              </svg>
            </span>
          ),
        )}

        {controls && (
          <button type="button" aria-label="Next page" disabled={page >= total} onClick={() => go(page + 1)} className={cn(base, 'text-cui-fg-2 hover:bg-cui-fill hover:text-cui-fg')}>
            <Chevron dir={1} size={s.icon} />
          </button>
        )}
      </div>
    </nav>
  )
}
