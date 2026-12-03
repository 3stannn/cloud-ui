// Docs-site chrome only: the buttons and dialog the playground itself needs (tooltips live in tooltips.tsx).
// Not part of the copyable library.
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react'
import { useIndicator } from '@/hooks/use-indicator'
import { cn } from '@/lib/cn'

const variants = {
  dark: 'bg-cui-primary text-cui-on-primary hover:bg-cui-primary-hover',
  soft: 'bg-cui-soft text-cui-fg hover:bg-cui-soft-hover',
  quiet: 'text-cui-fg hover:bg-cui-soft',
} as const

const sizes = {
  sm: 'h-8 gap-2 px-4 text-[12px]',
  md: 'h-12 gap-2 px-6 text-[12px]',
  icon: 'size-12 p-0',
} as const

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  leading?: ReactNode
}

export function Button({ variant = 'soft', size = 'md', leading, type = 'button', className, children, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-full font-bold leading-none',
        'transition-[background-color,scale] duration-200 ease-cui-glide active:scale-[0.97]',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {leading}
      {children}
    </button>
  )
}

/** Native <dialog>; backdrop click and Escape close it. */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={() => onOpenChange(false)}
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false)
      }}
      className={cn(
        'm-auto max-h-[calc(100svh-32px)] w-[min(448px,calc(100%-32px))] overflow-auto rounded-4xl bg-cui-raised p-0 text-cui-fg shadow-cui-pop outline-none ring-1 ring-cui-line',
        'translate-y-3 scale-95 opacity-0 transition-[opacity,scale,translate,display,overlay] transition-discrete duration-300 ease-cui-glide',
        'open:translate-y-0 open:scale-100 open:opacity-100 open:ease-cui-spring',
        'starting:open:translate-y-3 starting:open:scale-95 starting:open:opacity-0',
        'backdrop:bg-black/0 backdrop:transition-[background-color,backdrop-filter,display,overlay] backdrop:transition-discrete backdrop:duration-300',
        'open:backdrop:bg-black/40 open:backdrop:backdrop-blur-xs starting:open:backdrop:bg-black/0 starting:open:backdrop:backdrop-blur-none',
        className,
      )}
    >
      <div className="p-6 sm:p-8">
        <h2 id={titleId} className="text-[16px] font-extrabold leading-tight tracking-[-0.02em]">
          {title}
        </h2>
        {description && (
          <p id={descriptionId} className="mt-2 text-[12px] text-cui-muted text-pretty">
            {description}
          </p>
        )}
        {children && <div className="mt-6">{children}</div>}
        {footer && <div className="mt-8 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </dialog>
  )
}

/**
 * A panel that slides in from the right edge (up from the bottom on phones), over a dimmed page.
 * Native <dialog>, so focus stays inside; Escape and a click on the dimmed page close it. Panel
 * radius 24 with 8px padding, so the 16px cards inside sit concentric.
 */
export function Drawer({
  open,
  onOpenChange,
  label,
  children,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The id of the element that names the drawer, usually its heading. */
  label: string
  children?: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
    if (!open) return
    // The page behind stays put while the drawer is open.
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = overflow
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={label}
      onClose={() => onOpenChange(false)}
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false)
      }}
      className={cn(
        'fixed inset-x-2 bottom-2 top-auto m-0 max-h-[calc(100svh-16px)] w-auto max-w-none overflow-hidden rounded-(--cui-card-radius) bg-cui-raised p-0 text-cui-fg shadow-cui-pop outline-none ring-1 ring-cui-line',
        // A dialog is fit-content tall by default; from sm it stretches between its top and bottom insets instead.
        'sm:inset-y-2 sm:left-auto sm:right-2 sm:h-auto sm:max-h-none sm:w-112',
        'translate-y-full opacity-0 transition-[opacity,translate,display,overlay] transition-discrete duration-300 ease-cui-glide sm:translate-x-full sm:translate-y-0',
        'open:translate-x-0 open:translate-y-0 open:opacity-100 open:ease-cui-spring',
        'starting:open:translate-y-full starting:open:opacity-0 sm:starting:open:translate-x-full sm:starting:open:translate-y-0',
        'backdrop:bg-black/0 backdrop:transition-[background-color,backdrop-filter,display,overlay] backdrop:transition-discrete backdrop:duration-300',
        'open:backdrop:bg-black/40 open:backdrop:backdrop-blur-xs starting:open:backdrop:bg-black/0 starting:open:backdrop:backdrop-blur-none',
      )}
    >
      {/* Fills the panel, so a click inside never lands on the dialog itself (which means the dimmed page). */}
      <div className={cn('flex max-h-[inherit] flex-col overflow-y-auto p-2 sm:h-full sm:max-h-none', className)}>{children}</div>
    </dialog>
  )
}

/**
 * A row of choices with a raised pill that glides to the picked one.
 * Corner radius comes from --seg-r (default 12px) so a parent can make it concentric with its own corner;
 * the pill inside is always --seg-r minus the 4px padding. The track is 32px tall at either size.
 */
export function Segmented<T extends string>({
  value,
  onChange,
  choices,
  label,
  size = 'md',
  wrap = false,
}: {
  value: T
  onChange: (value: T) => void
  choices: readonly { value: T; label: ReactNode }[]
  label: string
  size?: 'sm' | 'md'
  /** Let choices flow onto more rows when they don't fit, instead of overflowing. */
  wrap?: boolean
}) {
  const { containerRef, rect, animate } = useIndicator<HTMLDivElement>(value)
  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label={label}
      className={cn('relative inline-flex rounded-(--seg-r,12px) bg-cui-soft p-1', wrap ? 'max-w-full flex-wrap' : 'shrink-0')}
    >
      <span
        aria-hidden="true"
        data-keep-motion=""
        className={cn('absolute left-0 top-0 rounded-[calc(var(--seg-r,12px)-4px)] bg-cui-raised shadow-cui-pill', animate && 'transition-[translate,width] duration-400 ease-cui-spring')}
        style={rect ? { width: rect.width, height: rect.height, translate: `${rect.x}px ${rect.y}px` } : { opacity: 0 }}
      />
      {choices.map((c) => (
        <button
          key={c.value}
          type="button"
          role="radio"
          aria-checked={c.value === value}
          data-indicator-key={c.value}
          onClick={() => onChange(c.value)}
          onKeyDown={(e) => {
            const i = choices.findIndex((x) => x.value === value)
            const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
            if (!step) return
            e.preventDefault()
            const next = choices[(i + step + choices.length) % choices.length]
            onChange(next.value)
            ;(e.currentTarget.parentElement?.querySelector(`[data-indicator-key="${CSS.escape(next.value)}"]`) as HTMLElement | null)?.focus()
          }}
          tabIndex={c.value === value ? 0 : -1}
          className={cn(
            'relative shrink-0 cursor-pointer whitespace-nowrap rounded-[calc(var(--seg-r,12px)-4px)] font-bold transition-colors duration-200 focus-visible:outline-offset-0',
            size === 'sm' ? 'h-6 px-2 text-[12px]' : 'h-6 px-3 text-[12px]',
            c.value === value ? 'text-cui-fg' : 'text-cui-muted hover:text-cui-fg',
          )}
        >
          {c.label}
        </button>
      ))}
    </div>
  )
}
