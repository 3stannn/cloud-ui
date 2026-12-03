import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'
import './rim-button.css'

const sizes = {
  sm: 'h-6 gap-1 px-2 text-[12px]',
  md: 'h-8 gap-2 px-3 text-[12px]',
  lg: 'h-12 gap-2 px-6 text-[16px]',
} as const

const shapes = {
  rounded: { sm: 'rounded-lg', md: 'rounded-lg', lg: 'rounded-xl' },
  pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
} as const

export interface RimButtonProps extends ComponentProps<'button'> {
  size?: keyof typeof sizes
  shape?: keyof typeof shapes
}

/** A dark button lit from above: a bright top rim, a dark outer edge, and a press that sinks in. */
export function RimButton({ size = 'md', shape = 'rounded', type = 'button', className, ...props }: RimButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'rim-button inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap font-semibold leading-none',
        'duration-300 ease-cui-spring active:scale-97 active:duration-100 active:ease-cui-glide',
        'disabled:pointer-events-none disabled:opacity-50',
        sizes[size],
        shapes[shape][size],
        className,
      )}
      {...props}
    />
  )
}
