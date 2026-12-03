import { createContext, useContext, useId, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

// Cards sit flush in the list with their content inset by `pad`; the focus ring follows the card.
// Card radii: sm 12, md 16, lg 24.
const sizes = {
  sm: { trigger: 'min-h-8 gap-2 py-2 text-[12px]', panel: 'pb-3 text-[12px]', pad: 'px-3', card: 'rounded-xl', icon: 16 },
  md: { trigger: 'min-h-12 gap-3 py-3 text-[14px]', panel: 'pb-4 text-[14px]', pad: 'px-4', card: 'rounded-2xl', icon: 16 },
  lg: { trigger: 'min-h-16 gap-4 py-4 text-[16px]', panel: 'pb-6 text-[16px]', pad: 'px-6', card: 'rounded-3xl', icon: 16 },
} as const

// line: hairlines between rows. plain: no separators, no fill. card: each item is its own soft card.
const variants = {
  line: { list: '', item: 'border-b border-cui-line last:border-b-0' },
  plain: { list: '', item: '' },
  card: {
    list: 'gap-2',
    item: 'bg-cui-fill transition-[background-color,opacity] duration-300 has-[>h3>button:enabled:hover]:not-data-open:bg-cui-fill-hover has-[>h3>button:focus-visible]:outline-2 has-[>h3>button:focus-visible]:outline-offset-4 has-[>h3>button:focus-visible]:outline-cui-accent',
  },
} as const

type Size = keyof typeof sizes
type Variant = keyof typeof variants

/**
 * The indicator at the end of each heading. A node turns half a circle when its item opens;
 * a function gets the open state and draws its own open look (e.g. a plus that turns into an x).
 */
export type AccordionIcon = ReactNode | ((open: boolean) => ReactNode)

interface AccordionContextValue {
  open: string[]
  toggle: (value: string) => void
  size: Size
  variant: Variant
  disabled: boolean
  icon?: AccordionIcon
}

const AccordionContext = createContext<AccordionContextValue | null>(null)

function useAccordion() {
  const ctx = useContext(AccordionContext)
  if (!ctx) throw new Error('AccordionItem must be used inside an Accordion')
  return ctx
}

/* ───────── Accordion ───────── */

export interface AccordionProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** Let several items stay open at once. Otherwise opening one closes the others. */
  multiple?: boolean
  /** Values of the open items. */
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  size?: Size
  variant?: Variant
  /** Locks every item in its current state. */
  disabled?: boolean
  /** Replaces the chevron on every item. See AccordionIcon. */
  icon?: AccordionIcon
}

/**
 * A stack of headings that each show or hide their content. The panel slides open to its
 * natural height and the chevron turns with a spring. Arrow keys, Home and End move between headings.
 *
 *   <Accordion defaultValue={['shipping']}>
 *     <AccordionItem value="shipping" title="When will it ship?">Within two days.</AccordionItem>
 *   </Accordion>
 */
export function Accordion({
  multiple = false,
  value: valueProp,
  defaultValue = [],
  onValueChange,
  size = 'md',
  variant = 'line',
  disabled = false,
  icon,
  className,
  onKeyDown,
  children,
  ...props
}: AccordionProps) {
  const [open, setOpen] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const ref = useRef<HTMLDivElement>(null)

  const toggle = (item: string) => {
    if (open.includes(item)) setOpen(open.filter((v) => v !== item))
    else setOpen(multiple ? [...open, item] : [item])
  }

  // Move between this accordion's own headings (not ones nested inside a panel).
  const onListKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    const triggers = [...(ref.current?.querySelectorAll<HTMLButtonElement>(':scope > div > h3 > button:not(:disabled)') ?? [])]
    const i = triggers.indexOf(e.target as HTMLButtonElement)
    if (i < 0) return
    e.preventDefault()
    const n = triggers.length
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n
    triggers[next]?.focus()
  }

  return (
    <AccordionContext.Provider value={{ open, toggle, size, variant, disabled, icon }}>
      <div ref={ref} onKeyDown={onListKeyDown} className={cn('flex w-full flex-col', variants[variant].list, className)} {...props}>
        {children}
      </div>
    </AccordionContext.Provider>
  )
}

/* ───────── Item ───────── */

export interface AccordionItemProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** Identifies the item in the Accordion's value. */
  value: string
  /** The heading, always shown. */
  title: ReactNode
  /** Locks this item in its current state, open or closed. */
  disabled?: boolean
  /** Replaces the chevron for this item only. */
  icon?: AccordionIcon
  children?: ReactNode
}

export function AccordionItem({ value, title, disabled: disabledProp, icon: iconProp, className, children, ...props }: AccordionItemProps) {
  const ctx = useAccordion()
  const { size, variant } = ctx
  const open = ctx.open.includes(value)
  const disabled = disabledProp || ctx.disabled
  const icon = iconProp !== undefined ? iconProp : ctx.icon
  const id = useId()
  const s = sizes[size]
  const isCard = variant === 'card'

  const indicator =
    typeof icon === 'function' ? (
      icon(open)
    ) : (
      <span className={cn('flex transition-[rotate] duration-300 ease-cui-spring', open && 'rotate-180')}>
        {icon ?? (
          <svg
            viewBox="0 0 24 24"
            width={s.icon}
            height={s.icon}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </span>
    )

  return (
    <div
      data-open={open || undefined}
      data-disabled={disabled || undefined}
      className={cn(variants[variant].item, isCard ? s.card : 'transition-opacity', 'data-disabled:opacity-50', className)}
      {...props}
    >
      <h3 className="m-0 font-[inherit]">
        <button
          type="button"
          id={`${id}-trigger`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          disabled={disabled}
          onClick={() => ctx.toggle(value)}
          className={cn(
            'flex w-full cursor-pointer select-none items-center justify-between text-left font-medium leading-snug text-cui-fg',
            'transition-colors duration-150 hover:text-cui-fg-2 disabled:cursor-not-allowed disabled:hover:text-cui-fg',
            isCard ? cn(s.pad, s.card, 'outline-none') : 'rounded-lg',
            s.trigger,
          )}
        >
          <span className="min-w-0">{title}</span>
          <span aria-hidden="true" className="flex shrink-0 text-cui-muted">
            {indicator}
          </span>
        </button>
      </h3>

      {/* Rows animate 0fr → 1fr, so the panel opens to its natural height without measuring. */}
      <div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={`${id}-trigger`}
        inert={!open}
        className={cn(
          'grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-200 ease-cui-glide',
          open && 'grid-rows-[1fr] opacity-100 duration-300',
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={cn(
              'leading-normal text-cui-muted transition-[translate] duration-300 ease-cui-glide',
              !open && '-translate-y-2',
              isCard && s.pad,
              s.panel,
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
