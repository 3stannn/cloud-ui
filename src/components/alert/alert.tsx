import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

// Only the icon takes the tone color; the box stays gray, like the rest of the library.
const tones = {
  default: { color: 'text-cui-fg-2', d: 'M12 16v-4M12 8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z' },
  success: { color: 'text-cui-success', d: 'm9 12 2 2 4-4M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z' },
  warning: { color: 'text-cui-warning', d: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z' },
  danger: { color: 'text-cui-danger', d: 'M12 8v4M12 16h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z' },
} as const

const variants = {
  soft: 'bg-cui-fill',
  outline: 'bg-cui-raised ring-1 ring-inset ring-cui-line',
} as const

export interface AlertProps extends Omit<ComponentProps<'div'>, 'title'> {
  tone?: keyof typeof tones
  variant?: keyof typeof variants
  title: ReactNode
  /** Under the title, in body text. Or pass children. */
  description?: ReactNode
  /** Buttons under the text, e.g. a small Button. */
  action?: ReactNode
  /** Shows an x and calls this when it's pressed. */
  onDismiss?: () => void
}

/**
 * A message in the flow of the page: a notice, a warning, a failure. 16px round with 8px padding,
 * so the dismiss button (8px) inside is concentric. Warnings and failures are announced.
 */
export function Alert({ tone = 'default', variant = 'soft', title, description, action, onDismiss, children, className, ...props }: AlertProps) {
  const t = tones[tone]
  const urgent = tone === 'warning' || tone === 'danger'
  return (
    <div role={urgent ? 'alert' : 'status'} className={cn('flex w-full items-start gap-1 rounded-2xl p-2 text-[14px]', variants[variant], className)} {...props}>
      <span className={cn('flex size-8 shrink-0 items-center justify-center', t.color)}>
        <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={t.d} />
        </svg>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-2 pr-2 leading-4">
        <p className="font-semibold text-cui-fg">{title}</p>
        {(description || children) && <div className="text-cui-fg-2">{description ?? children}</div>}
        {action && <div className="mt-2 flex flex-wrap gap-2">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-cui-muted transition-[background-color,color,scale] duration-300 ease-cui-spring hover:bg-cui-fill hover:text-cui-fg active:scale-[0.9] active:duration-100"
        >
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  )
}
