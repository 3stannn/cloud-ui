import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const sizes = {
  sm: 'h-4 min-w-4 rounded-sm px-1 text-[12px]',
  md: 'h-6 min-w-6 rounded-sm px-1 text-[12px]',
  lg: 'h-8 min-w-8 rounded-lg px-2 text-[14px]',
} as const

// raised: a key cap with a 2px lower edge; when pressed it sinks onto the edge.
const variants = {
  raised:
    'bg-cui-raised text-cui-fg-2 shadow-[inset_0_0_0_1px_var(--cui-line-strong),inset_0_-2px_0_var(--cui-line-strong)] data-pressed:translate-y-0.5 data-pressed:shadow-[inset_0_0_0_1px_var(--cui-line-strong)]',
  flat: 'bg-cui-fill text-cui-fg-2 data-pressed:bg-cui-fill-hover data-pressed:text-cui-fg',
} as const

export interface KbdProps extends ComponentProps<'kbd'> {
  size?: keyof typeof sizes
  variant?: keyof typeof variants
  /** Shows the key held down, e.g. while the user presses it. */
  pressed?: boolean
}

/** A keyboard key, for shortcuts in text or menus: <Kbd>Ctrl</Kbd> <Kbd>K</Kbd>. */
export function Kbd({ size = 'md', variant = 'raised', pressed = false, className, ...props }: KbdProps) {
  return (
    <kbd
      data-pressed={pressed || undefined}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-sans font-medium leading-none',
        'transition-[translate,box-shadow,background-color,color] duration-100 ease-cui-glide',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}
