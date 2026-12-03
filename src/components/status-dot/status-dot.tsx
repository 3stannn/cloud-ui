import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const tones = {
  success: 'bg-cui-success',
  warning: 'bg-cui-warning',
  danger: 'bg-cui-danger',
  info: 'bg-cui-accent',
  neutral: 'bg-[color-mix(in_oklab,var(--cui-muted)_70%,transparent)]',
} as const

const sizes = {
  sm: { dot: 'size-2', label: 'gap-1 text-[12px]' },
  md: { dot: 'size-2', label: 'gap-2 text-[14px]' },
  lg: { dot: 'size-2', label: 'gap-3 text-[16px]' },
} as const

export interface StatusDotProps extends ComponentProps<'span'> {
  tone?: keyof typeof tones
  size?: keyof typeof sizes
  /** A soft ring that keeps swelling out of the dot, for something in progress. */
  pulse?: boolean
}

/**
 * A colored dot with an optional label, for the state of a service or job: Operational, Deploying, Down.
 * Without a label, pass aria-label so the state isn't carried by color alone.
 */
export function StatusDot({ tone = 'neutral', size = 'md', pulse = false, className, children, ...props }: StatusDotProps) {
  const s = sizes[size]
  return (
    <span
      role={children ? undefined : 'img'}
      className={cn('inline-flex shrink-0 items-center whitespace-nowrap leading-none text-cui-fg', s.label, className)}
      {...props}
    >
      <span aria-hidden="true" className={cn('relative inline-flex shrink-0 rounded-full', tones[tone], s.dot)}>
        {pulse && <span className={cn('absolute inset-0 animate-ping rounded-full opacity-60', tones[tone])} />}
      </span>
      {children}
    </span>
  )
}
