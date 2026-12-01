// Docs-site chrome only: the buttons, tooltips and dialog the playground itself needs.
// Not part of the copyable library.
import { cloneElement, useEffect, useId, useRef, type ComponentProps, type ReactElement, type ReactNode } from 'react'
import { useIndicator } from '@/hooks/use-indicator'
import { cn } from '@/lib/cn'

const variants = {
  dark: 'bg-primary text-on-primary hover:bg-primary-hover',
  soft: 'bg-soft text-fg hover:bg-soft-hover',
  quiet: 'text-fg hover:bg-soft',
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
        'relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-full font-medium leading-none',
        'transition-[background-color,scale] duration-200 ease-glide active:scale-[0.97]',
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

const aligns = {
  start: 'left-0',
  center: 'left-1/2 -translate-x-1/2',
  end: 'right-0',
}

/** CSS-only tooltip: waits 300 ms on hover, shows at once on keyboard focus. */
export function Tooltip({
  content,
  side = 'top',
  align = 'center',
  children,
}: {
  content: ReactNode
  side?: 'top' | 'bottom'
  align?: keyof typeof aligns
  children: ReactElement<{ 'aria-describedby'?: string }>
}) {
  const id = useId()
  return (
    <span className="group/tooltip relative inline-flex">
      {cloneElement(children, { 'aria-describedby': id })}
      <span
        role="tooltip"
        id={id}
        className={cn(
          aligns[align],
          'pointer-events-none absolute z-40 w-max max-w-56 rounded-xl bg-primary px-3 py-2 text-[12px] font-medium leading-snug text-on-primary',
          'scale-95 opacity-0 transition-[opacity,scale] delay-0 duration-200 ease-glide',
          'group-hover/tooltip:scale-100 group-hover/tooltip:opacity-100 group-hover/tooltip:delay-300',
          'group-has-focus-visible/tooltip:scale-100 group-has-focus-visible/tooltip:opacity-100',
          side === 'top' ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-2 origin-top',
        )}
      >
        {content}
      </span>
    </span>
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
        'm-auto max-h-[calc(100svh-32px)] w-[min(448px,calc(100%-32px))] overflow-auto rounded-4xl bg-raised p-0 text-fg shadow-pop outline-none ring-1 ring-line',
        'translate-y-3 scale-95 opacity-0 transition-[opacity,scale,translate,display,overlay] transition-discrete duration-300 ease-glide',
        'open:translate-y-0 open:scale-100 open:opacity-100 open:ease-spring',
        'starting:open:translate-y-3 starting:open:scale-95 starting:open:opacity-0',
        'backdrop:bg-black/0 backdrop:transition-[background-color,backdrop-filter,display,overlay] backdrop:transition-discrete backdrop:duration-300',
        'open:backdrop:bg-black/40 open:backdrop:backdrop-blur-xs starting:open:backdrop:bg-black/0 starting:open:backdrop:backdrop-blur-none',
        className,
      )}
    >
      <div className="p-6 sm:p-8">
        <h2 id={titleId} className="text-[16px] font-semibold leading-tight tracking-[-0.02em]">
          {title}
        </h2>
        {description && (
          <p id={descriptionId} className="mt-2 text-[12px] text-muted text-pretty">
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
      className={cn('relative inline-flex rounded-(--seg-r,12px) bg-soft p-1', wrap ? 'max-w-full flex-wrap' : 'shrink-0')}
    >
      <span
        aria-hidden="true"
        data-keep-motion=""
        className={cn('absolute left-0 top-0 rounded-[calc(var(--seg-r,12px)-4px)] bg-raised shadow-pill', animate && 'transition-[translate,width] duration-400 ease-spring')}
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
            'relative shrink-0 cursor-pointer whitespace-nowrap rounded-[calc(var(--seg-r,12px)-4px)] font-medium transition-colors duration-200 focus-visible:outline-offset-0',
            size === 'sm' ? 'h-6 px-2 text-[12px]' : 'h-6 px-3 text-[12px]',
            c.value === value ? 'text-fg' : 'text-muted hover:text-fg',
          )}
        >
          {c.label}
        </button>
      ))}
    </div>
  )
}
