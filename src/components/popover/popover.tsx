import { cloneElement, isValidElement, useEffect, useId, useRef, type MouseEvent, type ReactElement, type ReactNode } from 'react'
import { useClickOutside } from '@/hooks/use-click-outside'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

// The panel springs out of the edge nearest its trigger.
const sides = {
  bottom: { pos: 'top-full mt-2', origin: 'origin-top', hidden: '-translate-y-1' },
  top: { pos: 'bottom-full mb-2', origin: 'origin-bottom', hidden: 'translate-y-1' },
} as const

// The panel is laid out in a frame as wide as its trigger, lined up by flex, which lets it run past
// either edge. Centering in layout keeps it on whole pixels; a -50% translate would put a panel of
// odd width on a half pixel and blur it.
const aligns = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
} as const

type TriggerProps = {
  onClick?: (e: MouseEvent<HTMLElement>) => void
  'aria-expanded'?: boolean
  'aria-haspopup'?: 'dialog'
  'aria-controls'?: string
}

export interface PopoverProps {
  /** One button that opens and closes the panel. It gets the click handler and aria attributes. */
  trigger: ReactElement<TriggerProps>
  children: ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  side?: keyof typeof sides
  align?: keyof typeof aligns
  /** Accessible name for the panel, e.g. 'Share'. */
  label?: string
  /** Goes on the panel; set a width here, e.g. 'w-80'. */
  className?: string
}

/**
 * A panel anchored to a button, for a few related controls or a short note.
 * Opens on click, closes on a click outside, on Escape (focus goes back to the trigger) or when focus leaves it.
 * The panel is 24px round with 16px padding, so a Button (8px) inside lines up concentric.
 */
export function Popover({
  trigger,
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = 'bottom',
  align = 'center',
  label,
  className,
}: PopoverProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const ref = useClickOutside<HTMLSpanElement>(() => setOpen(false), open)
  const panelRef = useRef<HTMLDivElement>(null)
  const id = useId()
  const s = sides[side]

  // Move focus into the panel when it opens, so the keyboard lands in it.
  useEffect(() => {
    if (open) panelRef.current?.focus({ preventScroll: true })
  }, [open])

  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) ref.current?.querySelector<HTMLElement>('[aria-haspopup="dialog"]')?.focus()
  }

  const button = isValidElement(trigger)
    ? cloneElement(trigger, {
        'aria-expanded': open,
        'aria-haspopup': 'dialog',
        'aria-controls': id,
        onClick: (e: MouseEvent<HTMLElement>) => {
          trigger.props.onClick?.(e)
          setOpen(!open)
        },
      })
    : trigger

  return (
    <span
      ref={ref}
      className="relative inline-flex"
      onBlur={(e) => {
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      {button}
      <div className={cn('pointer-events-none absolute inset-x-0 z-50 flex', s.pos, aligns[align])}>
        <div
          ref={panelRef}
          id={id}
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          inert={!open}
          data-open={open || undefined}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              close(true)
            }
          }}
          className={cn(
            'w-72 shrink-0 rounded-cui-card bg-cui-raised p-4 text-[14px] text-cui-fg-2 outline-none ring-1 ring-cui-line',
            'shadow-[0_1px_4px_rgb(var(--cui-shadow-rgb)/0.05),0_16px_48px_-16px_rgb(var(--cui-shadow-rgb)/0.24)]',
            'pointer-events-none scale-[0.96] opacity-0 transition-[opacity,scale,translate] duration-150 ease-cui-glide',
            'data-open:pointer-events-auto data-open:scale-100 data-open:opacity-100 data-open:duration-300 data-open:ease-cui-spring',
            s.origin,
            !open && s.hidden,
            className,
          )}
        >
          {children}
        </div>
      </div>
    </span>
  )
}
