import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'
import './spinner.css'

const sizes = { sm: 16, md: 24, lg: 32 } as const

export interface SpinnerProps extends Omit<ComponentProps<'span'>, 'children'> {
  variant?: 'ring' | 'dots' | 'bars'
  size?: keyof typeof sizes
  /** Read out in place of the spinner. */
  label?: string
}

/** Something is loading. Draws in the current text color, so it sits inside a Button or on any surface. */
export function Spinner({ variant = 'ring', size = 'md', label = 'Loading', className, ...props }: SpinnerProps) {
  const px = sizes[size]
  return (
    <span role="status" aria-label={label} className={cn('inline-flex shrink-0 items-center justify-center text-cui-fg', className)} style={{ width: px, height: px }} {...props}>
      {variant === 'ring' && (
        <svg viewBox="0 0 24 24" width={px} height={px} fill="none" aria-hidden="true" className="animate-spin [animation-duration:0.8s]">
          <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity={0.15} strokeWidth={2.5} />
          <path d="M21.5 12A9.5 9.5 0 0 0 12 2.5" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
        </svg>
      )}

      {variant === 'dots' && (
        <span aria-hidden="true" className="flex w-full items-center justify-between">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="aspect-square w-1/4 rounded-full bg-current animate-[spinner-dot_1.2s_ease-in-out_infinite]"
              style={{ animationDelay: `${i * 0.16}s` }}
            />
          ))}
        </span>
      )}

      {variant === 'bars' && (
        <svg viewBox="0 0 24 24" width={px} height={px} aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <line
              key={i}
              x1="12"
              y1="3"
              x2="12"
              y2="7.5"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              transform={`rotate(${i * 45} 12 12)`}
              className="animate-[spinner-bar_0.8s_linear_infinite]"
              style={{ animationDelay: `${(i - 8) * 0.1}s` }}
            />
          ))}
        </svg>
      )}
    </span>
  )
}
