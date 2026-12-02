import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

// Heights and radii match Button and the Dropdown trigger, so they line up in a row.
const sizes = {
  sm: 'h-6 w-44 rounded-lg px-2 text-[12px]',
  md: 'h-8 w-56 rounded-lg px-3 text-[12px]',
  lg: 'h-12 w-64 rounded-xl px-4 text-[16px]',
} as const

// Focus shows a faint gray halo outside the field, no outline or ink edge.
const variants = {
  soft: 'bg-fill hover:bg-fill-hover focus:bg-fill-hover focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--fg)_9%,transparent)]',
  outline:
    'bg-raised shadow-[inset_0_0_0_1px_var(--line-strong)] focus:shadow-[inset_0_0_0_1px_var(--line-strong),0_0_0_4px_color-mix(in_oklab,var(--fg)_9%,transparent)]',
} as const

export interface InputProps extends Omit<ComponentProps<'input'>, 'size'> {
  size?: keyof typeof sizes
  variant?: keyof typeof variants
}

/** A single-line text field. Set a width with className, e.g. 'w-full'. */
export function Input({ size = 'md', variant = 'soft', type = 'text', className, ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        'min-w-0 outline-none font-medium leading-none text-fg placeholder:font-normal placeholder:text-muted',
        'transition-[background-color,box-shadow] duration-200 ease-glide',
        'disabled:pointer-events-none disabled:opacity-50',
        // The browser's own clear button on type="search" doesn't match; bring your own.
        '[&::-webkit-search-cancel-button]:appearance-none',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}
