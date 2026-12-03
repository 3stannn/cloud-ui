import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const variants = {
  solid: 'bg-cui-primary text-cui-on-primary hover:bg-cui-primary-hover',
  soft: 'bg-cui-fill text-cui-fg hover:bg-cui-fill-hover',
  outline: 'bg-transparent text-cui-fg shadow-[inset_0_0_0_1px_var(--cui-line-strong)] hover:bg-cui-fill',
  ghost: 'bg-transparent text-cui-fg hover:bg-cui-fill',
} as const

const sizes = {
  sm: 'h-6 gap-1 px-2 text-[12px]',
  md: 'h-8 gap-2 px-3 text-[12px]',
  lg: 'h-12 gap-2 px-6 text-[16px]',
} as const

const shapes = {
  rounded: { sm: 'rounded-lg', md: 'rounded-lg', lg: 'rounded-xl' },
  pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
} as const

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  shape?: keyof typeof shapes
}

/** A monochrome button that squeezes slightly when pressed and springs back on release. */
export function Button({ variant = 'solid', size = 'md', shape = 'rounded', type = 'button', className, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap font-medium leading-none',
        // color fades with the background, so switching variant (e.g. Follow → Following) never flashes dark-on-dark.
        'transition-[background-color,color,box-shadow,scale] duration-300 ease-cui-spring active:scale-[0.95] active:duration-100 active:ease-cui-glide',
        'disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        shapes[shape][size],
        className,
      )}
      {...props}
    />
  )
}
