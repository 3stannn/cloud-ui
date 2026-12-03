import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import './progress-bar.css'

// Track heights from the size scale; a pill at any height.
const sizes = {
  sm: { track: 'h-0.5', text: 'text-[12px]' },
  md: { track: 'h-1', text: 'text-[12px]' },
  lg: { track: 'h-2', text: 'text-[14px]' },
} as const

export interface ProgressBarProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** How far along, from 0 to max. Leave out for a bar that sweeps while the end is unknown. */
  value?: number
  max?: number
  /** Shown above the bar, left. */
  label?: ReactNode
  /** Shows the percentage above the bar, right. */
  showValue?: boolean
  size?: keyof typeof sizes
}

/** How far a task has come. The fill glides to each new value; with no value it sweeps. */
export function ProgressBar({ value, max = 100, label, showValue = false, size = 'md', className, ...props }: ProgressBarProps) {
  const s = sizes[size]
  const known = value !== undefined
  const pct = known ? Math.min(100, Math.max(0, (value / max) * 100)) : 0

  return (
    <div className={cn('flex w-64 flex-col gap-2', className)} {...props}>
      {(label || (showValue && known)) && (
        <div className={cn('flex items-baseline justify-between gap-4 font-medium leading-none', s.text)}>
          <span className="text-cui-fg">{label}</span>
          {showValue && known && <span className="tabular-nums text-cui-muted">{Math.round(pct)}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={known ? value : undefined}
        aria-label={typeof label === 'string' ? label : undefined}
        className={cn('relative w-full overflow-hidden rounded-full bg-cui-fill', s.track)}
      >
        {known ? (
          <div
            className="h-full rounded-full bg-cui-primary transition-[width] duration-500 ease-cui-glide"
            style={{ width: `${pct}%` }}
          />
        ) : (
          <div className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-cui-primary animate-[progress-bar-sweep_1.4s_cubic-bezier(0.65,0,0.35,1)_infinite]" />
        )}
      </div>
    </div>
  )
}
