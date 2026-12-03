import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

const sizes = {
  sm: 'max-w-80',
  md: 'max-w-112',
  lg: 'max-w-144',
} as const

export interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  /** One line under the title, read out when the modal opens. */
  description?: ReactNode
  children?: ReactNode
  /** Buttons along the bottom, right-aligned, e.g. Cancel and Confirm. */
  footer?: ReactNode
  size?: keyof typeof sizes
  /** Closes on a click on the dimmed backdrop. Escape always closes. */
  dismissable?: boolean
  /** The x in the top-right corner. */
  closeButton?: boolean
  /** Goes on the panel. */
  className?: string
}

const CLOSE_MS = 200

/**
 * A dialog over a dimmed page, built on the native <dialog>: focus stays inside while open
 * and goes back to where it was after. The panel springs up on open and fades on close.
 * Panel radius 24 with 16px padding, so Buttons (8px) inside sit concentric.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  dismissable = true,
  closeButton = true,
  className,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  // `shown` lags `open` by a frame going in and leads it going out, so the transitions can run.
  const [shown, setShown] = useState(false)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) dialog.showModal()
      const root = document.documentElement
      const overflow = root.style.overflow
      root.style.overflow = 'hidden'
      const frame = requestAnimationFrame(() => setShown(true))
      return () => {
        cancelAnimationFrame(frame)
        root.style.overflow = overflow
      }
    }
    setShown(false)
    if (!dialog.open) return
    const timer = window.setTimeout(() => dialog.close(), CLOSE_MS)
    return () => window.clearTimeout(timer)
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      data-open={shown || undefined}
      onCancel={(e) => {
        // Escape: run our close so it animates out instead of vanishing.
        e.preventDefault()
        onOpenChange(false)
      }}
      className="group fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[rgb(var(--cui-shadow-rgb)/0.4)] opacity-0 backdrop-blur-xs transition-opacity duration-200 ease-cui-glide group-data-open:opacity-100 group-data-open:duration-300"
      />
      <div
        className="relative grid size-full place-items-center overflow-y-auto p-4"
        onPointerDown={(e) => {
          if (dismissable && e.target === e.currentTarget) onOpenChange(false)
        }}
      >
        <div
          className={cn(
            'relative flex w-full flex-col rounded-cui-card bg-cui-raised p-4 text-cui-fg ring-1 ring-cui-line shadow-cui-pop',
            'translate-y-2 scale-[0.96] opacity-0 transition-[opacity,scale,translate] duration-200 ease-cui-glide',
            'group-data-open:translate-y-0 group-data-open:scale-100 group-data-open:opacity-100 group-data-open:duration-400 group-data-open:ease-cui-spring',
            sizes[size],
            className,
          )}
        >
          <div className={cn('px-2 pt-2', closeButton && 'pr-12')}>
            <h2 id={titleId} className="text-[16px] font-semibold leading-6 text-cui-fg">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-[14px] text-cui-muted">
                {description}
              </p>
            )}
          </div>

          {children && <div className="px-2 pt-4 text-[14px] text-cui-fg-2">{children}</div>}

          {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
          {!footer && <div className="h-2" />}

          {closeButton && (
            <button
              type="button"
              aria-label="Close"
              onClick={() => onOpenChange(false)}
              className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-cui-muted transition-[background-color,color,scale] duration-300 ease-cui-spring hover:bg-cui-fill hover:text-cui-fg active:scale-[0.9] active:duration-100"
            >
              <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}
