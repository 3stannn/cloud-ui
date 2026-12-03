import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'
import './skeleton.css'

export interface SkeletonProps extends ComponentProps<'div'> {
  /** shimmer: a band of light sweeps across. pulse: the block breathes. none: still. */
  animation?: 'shimmer' | 'pulse' | 'none'
}

/**
 * A gray placeholder in the shape of content that's still loading. Give it a size and radius
 * with className, e.g. 'h-4 w-48 rounded-full' for a line or 'size-12 rounded-full' for an avatar.
 * Hidden from screen readers; mark the loading region with aria-busy instead.
 */
export function Skeleton({ animation = 'shimmer', className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('relative isolate overflow-hidden rounded-lg bg-cui-fill', animation === 'pulse' && 'animate-pulse', className)}
      {...props}
    >
      {animation === 'shimmer' && (
        <div className="absolute inset-0 bg-linear-to-r from-transparent via-[color-mix(in_oklab,var(--cui-fg)_6%,transparent)] to-transparent animate-[skeleton-shimmer_1.6s_ease-in-out_infinite]" />
      )}
    </div>
  )
}
