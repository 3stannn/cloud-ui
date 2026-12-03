import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

// The line is a border, not a filled box, so dashed and dotted come for free.
const variants = {
  solid: 'border-solid',
  dashed: 'border-dashed',
  dotted: 'border-dotted',
} as const

const lines = {
  horizontal: 'w-full border-t',
  vertical: 'self-stretch border-l',
} as const

export interface SeparatorProps extends ComponentProps<'div'> {
  orientation?: keyof typeof lines
  variant?: keyof typeof variants
  /**
   * Purely visual, so screen readers skip it. Leave it off when the line really splits
   * two groups of content, and it's announced as a separator.
   */
  decorative?: boolean
}

/**
 * A hairline between groups of content, across or down. Give it children for a short label
 * in the middle, like "or" between two sign-in options.
 * Vertical ones stretch to the height of their flex row.
 */
export function Separator({
  orientation = 'horizontal',
  variant = 'solid',
  decorative = false,
  className,
  children,
  ...props
}: SeparatorProps) {
  const vertical = orientation === 'vertical'
  const line = cn('shrink-0 border-cui-line', variants[variant])

  // With a label the text is real content, so it's read out as is and only the lines are hidden.
  if (children != null && children !== false) {
    return (
      <div
        className={cn(
          'flex shrink-0 items-center whitespace-nowrap text-[12px] leading-none text-cui-muted',
          vertical ? 'flex-col gap-2 self-stretch' : 'w-full gap-3',
          className,
        )}
        {...props}
      >
        <span aria-hidden="true" className={cn(line, vertical ? 'flex-1 border-l' : 'flex-1 border-t')} />
        {children}
        <span aria-hidden="true" className={cn(line, vertical ? 'flex-1 border-l' : 'flex-1 border-t')} />
      </div>
    )
  }

  return (
    <div
      role={decorative ? 'none' : 'separator'}
      aria-orientation={!decorative && vertical ? 'vertical' : undefined}
      className={cn(line, lines[orientation], className)}
      {...props}
    />
  )
}
