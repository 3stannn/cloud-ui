import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'
import './logo-trace-loader.css'

// The CloudUI mark: the outer puffs as one shape, the pill eyes cut out as gaps.
const CLOUD = 'M12.01 46.67A22 22 0 0 1 36.63 24.16A28 28 0 0 1 89.77 32.4A18 18 0 0 1 103.55 54A18 18 0 0 1 86 76H26A18 18 0 0 1 12.01 46.67Z'
const EYES = 'M45 46.5a3.5 3.5 0 0 1 7 0v7a3.5 3.5 0 0 1-7 0ZM61 46.5a3.5 3.5 0 0 1 7 0v7a3.5 3.5 0 0 1-7 0Z'

// Width in px, from the size scale. The mark is 96 × 68.
const sizes = { sm: 32, md: 48, lg: 64 } as const

export interface LogoTraceLoaderProps extends Omit<ComponentProps<'span'>, 'children'> {
  size?: keyof typeof sizes
  /** Stop tracing and settle on the filled mark. */
  done?: boolean
  /** Read out in place of the loader. */
  label?: string
}

/**
 * Something is loading: a stroke runs around the cloud's outline, draws all of it, then fills in as the mark.
 * Set `done` to settle on the filled mark. Draws in the current text color.
 */
export function LogoTraceLoader({ size = 'md', done = false, label = 'Loading', className, ...props }: LogoTraceLoaderProps) {
  const width = sizes[size]
  return (
    <span
      role="status"
      aria-label={done ? undefined : label}
      aria-busy={!done}
      data-cui-done={done ? '' : undefined}
      className={cn('cui-logo-trace inline-flex shrink-0 text-cui-fg', className)}
      {...props}
    >
      <svg viewBox="6 6 100 72" width={width} height={(width * 72) / 100} fill="none" aria-hidden="true" overflow="visible">
        <path d={CLOUD} stroke="currentColor" strokeOpacity={0.15} strokeWidth={4} strokeLinejoin="round" />
        <path className="cui-logo-trace-fill" d={CLOUD + EYES} fill="currentColor" fillRule="evenodd" />
        <path className="cui-logo-trace-line" d={CLOUD} pathLength={100} stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}
