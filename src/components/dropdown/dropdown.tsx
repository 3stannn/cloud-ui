import { Fragment, useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react'
import { useClickOutside } from '@/hooks/use-click-outside'
import { useControllableState } from '@/hooks/use-controllable-state'
import { useRovingFocus } from '@/hooks/use-roving-focus'
import { cn } from '@/lib/cn'

export interface DropdownOption {
  value: string
  label: string
  disabled?: boolean
  /** A 16px icon before the label, e.g. a stroke SVG. */
  icon?: ReactNode
  /** A second, quieter line under the label. */
  description?: string
  /** Shown at the row's end, e.g. '⌘N'. Display only: wire the keys yourself. */
  shortcut?: string
  /** Marks a destructive row, e.g. Delete. */
  danger?: boolean
  /** Heading of the group this row belongs to. Rows in a row with the same section are grouped under it. */
  section?: string
}

// Trigger radii match Button. Menu items round at menu radius minus menu padding.
// Rows with a description grow to fit both lines; heading and sub text stay one step quieter.
const sizes = {
  sm: { wrap: 'w-44', trigger: 'h-6 gap-2 rounded-lg pl-2 pr-1 text-[12px]', menu: 'rounded-xl p-1', item: 'h-6 rounded-lg px-2 text-[12px]', tall: 'py-1', head: 'px-2 pb-1 pt-2', sub: 'text-[12px]', icon: 16 },
  md: { wrap: 'w-56', trigger: 'h-8 gap-2 rounded-lg pl-3 pr-2 text-[12px]', menu: 'rounded-xl p-1', item: 'h-8 rounded-lg px-2 text-[12px]', tall: 'py-2', head: 'px-2 pb-1 pt-2', sub: 'text-[12px]', icon: 16 },
  lg: { wrap: 'w-64', trigger: 'h-12 gap-2 rounded-xl pl-4 pr-3 text-[16px]', menu: 'rounded-2xl p-1', item: 'h-8 rounded-xl px-3 text-[16px]', tall: 'py-2', head: 'px-3 pb-1 pt-2', sub: 'text-[14px]', icon: 16 },
} as const

const variants = {
  outline: 'bg-cui-raised shadow-[inset_0_0_0_1px_var(--cui-line-strong)] hover:bg-cui-fill',
  soft: 'bg-cui-fill hover:bg-cui-fill-hover',
} as const

type Size = keyof typeof sizes

function Icon({ d, size, className }: { d: string; size: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <path d={d} />
    </svg>
  )
}

/* ───────── Menu ───────── */

export interface DropdownMenuProps extends Omit<ComponentProps<'div'>, 'children'> {
  options: DropdownOption[]
  /** The picked value; its row gets a check. */
  value?: string
  /** Index of the highlighted row (hover or keyboard). */
  active?: number
  open?: boolean
  size?: Size
  onActiveChange?: (index: number) => void
  onPick?: (index: number) => void
  /** Receives each row element, e.g. for focus management. */
  onItemRef?: (index: number, el: HTMLElement | null) => void
}

/**
 * The floating list on its own. Dropdown positions and drives it; render it directly
 * (with className="static") to show the list inline.
 */
export function DropdownMenu({
  options,
  value,
  active = -1,
  open = true,
  size = 'md',
  onActiveChange,
  onPick,
  onItemRef,
  className,
  ...props
}: DropdownMenuProps) {
  const s = sizes[size]
  return (
    <div
      role="listbox"
      tabIndex={-1}
      inert={!open}
      data-open={open || undefined}
      className={cn(
        'absolute left-0 top-full z-50 mt-2 max-h-96 w-full origin-top overflow-y-auto bg-cui-raised shadow-[0_1px_4px_rgb(var(--cui-shadow-rgb)/0.05),0_8px_24px_-8px_rgb(var(--cui-shadow-rgb)/0.14)] ring-1 ring-cui-line outline-none',
        'pointer-events-none -translate-y-1 scale-[0.96] opacity-0 transition-[opacity,scale,translate] duration-150 ease-cui-glide',
        'data-open:pointer-events-auto data-open:translate-y-0 data-open:scale-100 data-open:opacity-100 data-open:duration-300 data-open:ease-cui-spring',
        s.menu,
        className,
      )}
      {...props}
    >
      {options.map((o, i) => {
        const isSelected = o.value === value
        const newSection = o.section !== undefined && o.section !== options[i - 1]?.section
        return (
          <Fragment key={o.value}>
            {newSection && (
              <div
                role="presentation"
                className={cn(
                  'select-none text-[12px] font-medium text-cui-muted',
                  i > 0 && 'mt-1 border-t border-cui-line',
                  s.head,
                )}
              >
                {o.section}
              </div>
            )}
            <div
              ref={(el) => onItemRef?.(i, el)}
              role="option"
              aria-selected={isSelected}
              aria-disabled={o.disabled || undefined}
              data-active={i === active || undefined}
              data-danger={o.danger || undefined}
              tabIndex={i === active ? 0 : -1}
              onFocus={() => onActiveChange?.(i)}
              onPointerMove={(e) => !o.disabled && e.currentTarget.focus()}
              onClick={() => onPick?.(i)}
              className={cn(
                'flex cursor-pointer select-none items-center gap-2 text-cui-fg-2 outline-none transition-colors duration-150',
                'data-active:bg-cui-fill data-active:text-cui-fg aria-selected:font-medium aria-selected:text-cui-fg',
                'data-danger:text-cui-danger data-danger:data-active:text-cui-danger',
                'aria-disabled:cursor-default aria-disabled:opacity-50',
                s.item,
                o.description && cn('h-auto', s.tall),
              )}
            >
              {o.icon && <span className={cn('flex shrink-0 text-cui-muted in-data-active:text-current in-data-danger:text-current', o.description && 'self-start pt-0.5')}>{o.icon}</span>}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{o.label}</span>
                {o.description && <span className={cn('truncate font-normal text-cui-muted', s.sub)}>{o.description}</span>}
              </span>
              {o.shortcut && (
                // One span per key so ⌘ and the letter don't run together.
                <kbd className="flex shrink-0 gap-1 font-[inherit] text-[12px] font-normal text-cui-muted">
                  {[...o.shortcut].map((k, n) => (
                    <span key={n}>{k}</span>
                  ))}
                </kbd>
              )}
              {isSelected && <Icon d="M20 6 9 17l-5-5" size={s.icon} />}
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}

/* ───────── Dropdown ───────── */

export interface DropdownProps {
  options: DropdownOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Called when the highlight moves to another option, by pointer or arrow keys (not when the menu opens). E.g. to play a hover sound. */
  onHighlightChange?: (value: string) => void
  /** Shown while nothing is picked. */
  placeholder?: string
  /** Accessible name for the trigger and the list, e.g. 'Sort by'. */
  label?: string
  /** Adds a hidden input so the value submits with a form. */
  name?: string
  size?: Size
  variant?: keyof typeof variants
  disabled?: boolean
  /** Goes on the wrapper; set a width here, e.g. 'w-full'. */
  className?: string
}

/**
 * Pick one value from a short list. The menu springs open under the trigger and
 * works fully from the keyboard: arrows, Home/End, type to jump, Enter to pick, Escape to close.
 */
export function Dropdown({
  options,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onHighlightChange,
  placeholder = 'Select',
  label,
  name,
  size = 'md',
  variant = 'soft',
  disabled,
  className,
}: DropdownProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const s = sizes[size]

  const isDisabled = (i: number) => !!options[i]?.disabled
  const roving = useRovingFocus({ count: options.length, isDisabled })
  const selected = options.findIndex((o) => o.value === value)
  const first = options.findIndex((o) => !o.disabled)
  const last = options.length - 1 - [...options].reverse().findIndex((o) => !o.disabled)

  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false), open)

  // Focus the active option once the menu is open.
  const { active, getItem } = roving
  useEffect(() => {
    if (open) getItem(active)?.focus()
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const openAt = (index: number) => {
    if (index < 0 || index >= options.length) return
    roving.setActive(index)
    setOpen(true)
  }
  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) triggerRef.current?.focus()
  }
  const choose = (i: number) => {
    if (isDisabled(i)) return
    setValue(options[i].value)
    close(true)
  }

  const onTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      openAt(selected >= 0 && !isDisabled(selected) ? selected : e.key === 'ArrowDown' ? first : last)
    }
  }

  // Type to jump: matches the start of a label; typing the same letter again cycles.
  const typed = useRef({ text: '', timer: 0 })
  const typeahead = (key: string) => {
    const t = typed.current
    window.clearTimeout(t.timer)
    t.text += key.toLowerCase()
    t.timer = window.setTimeout(() => (t.text = ''), 500)
    const from = t.text.length === 1 ? roving.active + 1 : roving.active
    for (let n = 0; n < options.length; n++) {
      const i = (from + n) % options.length
      if (!isDisabled(i) && options[i].label.toLowerCase().startsWith(t.text)) {
        roving.getItem(i)?.focus()
        return
      }
    }
  }

  const onListKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close(true)
    } else if (e.key === 'Tab') {
      setOpen(false)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(roving.active)
    } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      typeahead(e.key)
    } else {
      roving.onKeyDown(e)
    }
  }

  const current = options[selected]

  return (
    <div
      ref={ref}
      className={cn('relative inline-flex', s.wrap, className)}
      onBlur={(e) => {
        // Keyboard focus leaving the dropdown (e.g. Tab) closes it.
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={label}
        onClick={() => (open ? close(false) : openAt(selected >= 0 && !isDisabled(selected) ? selected : first))}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          'flex w-full cursor-pointer select-none items-center justify-between text-left font-medium leading-none text-cui-fg',
          'transition-[background-color,box-shadow,scale] duration-300 ease-cui-spring active:scale-[0.97] active:duration-100 active:ease-cui-glide',
          'disabled:pointer-events-none disabled:opacity-50',
          variants[variant],
          s.trigger,
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {current?.icon && <span className="flex shrink-0 text-cui-muted">{current.icon}</span>}
          <span className={cn('min-w-0 truncate', !current && 'text-cui-muted')}>{current ? current.label : placeholder}</span>
        </span>
        <Icon d="m6 9 6 6 6-6" size={s.icon} className={cn('text-cui-muted transition-[rotate] duration-300 ease-cui-spring', open && 'rotate-180')} />
      </button>

      <DropdownMenu
        id={listId}
        aria-label={label}
        options={options}
        value={value}
        active={roving.active}
        open={open}
        size={size}
        onActiveChange={(i) => {
          if (open && i !== roving.active) onHighlightChange?.(options[i].value)
          roving.setActive(i)
        }}
        onPick={choose}
        onItemRef={(i, el) => roving.getItemProps(i).ref(el)}
        onKeyDown={onListKeyDown}
      />

      {name && <input type="hidden" name={name} value={value} />}
    </div>
  )
}
