import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

// Where the tip sits, and the side it slides in from (it travels 4px toward its trigger).
// `frame` spans the trigger's side and centers the tip in it with flex, which can overflow evenly
// both ways. Centering in layout keeps the tip on whole pixels; a -50% translate would land it on
// a half pixel whenever its width is odd, and blur its text.
const placements = {
  top: { frame: 'inset-x-0 bottom-full mb-2 justify-center', origin: 'origin-bottom', hidden: 'translate-y-1' },
  bottom: { frame: 'inset-x-0 top-full mt-2 justify-center', origin: 'origin-top', hidden: '-translate-y-1' },
  left: { frame: 'inset-y-0 right-full mr-2 items-center', origin: 'origin-right', hidden: 'translate-x-1' },
  right: { frame: 'inset-y-0 left-full ml-2 items-center', origin: 'origin-left', hidden: '-translate-x-1' },
} as const

const variants = {
  // Inverted: black on light themes, white on dark ones.
  solid: 'bg-cui-primary text-cui-on-primary',
  raised: 'bg-cui-raised text-cui-fg ring-1 ring-cui-line shadow-cui-pill',
} as const

// Once one tooltip has shown, moving to the next one shows it at once instead of waiting again.
let lastClosed = 0
const WARM_MS = 400

export interface TooltipProps {
  /** What the tooltip says. Keep it short; it is read out as the trigger's description. */
  content: ReactNode
  /** One focusable element, e.g. a Button. It gets aria-describedby while the tip shows. */
  children: ReactElement
  placement?: keyof typeof placements
  variant?: keyof typeof variants
  /** Milliseconds the pointer rests on the trigger before the tip shows. */
  delay?: number
  disabled?: boolean
  /** Goes on the tip. */
  className?: string
}

/**
 * A short label that shows on hover or keyboard focus. It waits a moment before showing,
 * then shows at once while you move between triggers. Escape hides it.
 */
export function Tooltip({ content, children, placement = 'top', variant = 'solid', delay = 400, disabled, className }: TooltipProps) {
  const [open, setOpen] = useState(false)
  const timer = useRef(0)
  const id = useId()
  const p = placements[placement]

  const show = (wait: number) => {
    if (disabled) return
    window.clearTimeout(timer.current)
    const warm = Date.now() - lastClosed < WARM_MS
    if (warm || wait === 0) setOpen(true)
    else timer.current = window.setTimeout(() => setOpen(true), wait)
  }
  const hide = () => {
    window.clearTimeout(timer.current)
    setOpen((was) => {
      if (was) lastClosed = Date.now()
      return false
    })
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const trigger = isValidElement<{ 'aria-describedby'?: string }>(children)
    ? cloneElement(children, { 'aria-describedby': open ? id : children.props['aria-describedby'] })
    : children

  return (
    <span
      className="relative inline-flex"
      onPointerEnter={(e) => e.pointerType === 'mouse' && show(delay)}
      onPointerLeave={hide}
      onPointerDown={hide}
      onFocus={(e) => e.target.matches(':focus-visible') && show(0)}
      onBlur={hide}
    >
      {trigger}
      <span className={cn('pointer-events-none absolute z-50 flex', p.frame)}>
        <span
          id={id}
          role="tooltip"
          data-open={open || undefined}
          className={cn(
            'w-max max-w-64 shrink-0 rounded-lg px-2 py-1 text-[12px] font-medium leading-4',
            'scale-[0.96] opacity-0 transition-[opacity,scale,translate] duration-150 ease-cui-glide',
            'data-open:scale-100 data-open:opacity-100 data-open:duration-200',
            p.origin,
            !open && p.hidden,
            variants[variant],
            className,
          )}
        >
          {content}
        </span>
      </span>
    </span>
  )
}
