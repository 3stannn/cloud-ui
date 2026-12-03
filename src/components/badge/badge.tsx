import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

// solid (default): the pill is filled with the real tone color, text picked to read on it.
const solids = {
  default: 'bg-cui-fg/12 text-cui-fg',
  accent: 'bg-cui-accent-fill text-white',
  success: 'bg-cui-success-fill text-black',
  warning: 'bg-cui-warning-fill text-black',
  danger: 'bg-cui-danger-fill text-white',
} as const

// gray: every tone shares one see-through gray fill, with text in the real tone color.
const grays = {
  default: 'bg-cui-fg/12 text-cui-fg',
  accent: 'bg-cui-fg/12 text-cui-accent-fill',
  success: 'bg-cui-fg/12 text-cui-success-fill',
  warning: 'bg-cui-fg/12 text-cui-warning-fill',
  danger: 'bg-cui-fg/12 text-cui-danger-fill',
} as const

const sizes = {
  sm: 'h-4 px-2 text-[12px]',
  md: 'h-6 px-2 text-[12px]',
  lg: 'h-8 px-3 text-[16px]',
} as const

export interface BadgeProps extends ComponentProps<'span'> {
  tone?: keyof typeof solids
  size?: keyof typeof sizes
  fill?: 'solid' | 'gray'
}

/** A small pill label for a state or category, e.g. Live, Draft, Beta. */
export function Badge({ tone = 'default', size = 'md', fill = 'solid', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center gap-1 whitespace-nowrap rounded-full font-semibold leading-none',
        fill === 'solid' ? solids[tone] : grays[tone],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}
