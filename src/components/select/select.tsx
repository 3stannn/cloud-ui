import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useClickOutside } from '@/hooks/use-click-outside'
import { useControllableState } from '@/hooks/use-controllable-state'
import { useRovingFocus } from '@/hooks/use-roving-focus'
import { cn } from '@/lib/cn'

export interface SelectOption {
  value: string
  label: string
  /** A muted line under the label inside the list. */
  description?: string
  disabled?: boolean
}

// Trigger radii match Input and Button. Rows round at list radius minus list padding (4px).
const sizes = {
  sm: { trigger: 'h-6 rounded-lg pl-2 pr-1 text-[12px]', list: 'rounded-xl p-1', item: 'min-h-6 rounded-lg px-2 py-1 text-[12px]', icon: 16, label: 'text-[12px]' },
  md: { trigger: 'h-8 rounded-lg pl-3 pr-2 text-[12px]', list: 'rounded-xl p-1', item: 'min-h-8 rounded-lg px-2 py-2 text-[12px]', icon: 16, label: 'text-[12px]' },
  lg: { trigger: 'h-12 rounded-xl pl-4 pr-3 text-[16px]', list: 'rounded-2xl p-1', item: 'min-h-8 rounded-xl px-3 py-2 text-[16px]', icon: 16, label: 'text-[14px]' },
} as const

const variants = {
  soft: 'bg-cui-fill hover:bg-cui-fill-hover',
  outline: 'bg-cui-raised shadow-[inset_0_0_0_1px_var(--cui-line-strong)] hover:bg-cui-fill',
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

interface BaseProps {
  options: readonly SelectOption[]
  /** Shown above the field and used as its accessible name. */
  label: ReactNode
  /** A muted hint under the field. */
  description?: ReactNode
  placeholder?: string
  size?: Size
  variant?: keyof typeof variants
  /** Adds hidden inputs so the value submits with a form. */
  name?: string
  disabled?: boolean
  /** Called when the highlight moves to another option, by pointer, arrow keys or typing (not when the list opens). E.g. to play a hover sound. */
  onHighlightChange?: (value: string) => void
  /** Goes on the wrapper; set a width here, e.g. 'w-full'. */
  className?: string
}

interface SingleProps extends BaseProps {
  multiple?: false
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
}

interface MultipleProps extends BaseProps {
  multiple: true
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
}

export type SelectProps = SingleProps | MultipleProps

/**
 * A labeled form field that opens a list to pick from. With `multiple`, rows toggle and the
 * list stays open. Arrows, Home/End and typing move the highlight; Enter or Space picks.
 */
export function Select(props: SelectProps) {
  const { options, label, description, placeholder = 'Select', size = 'md', variant = 'soft', name, disabled, onHighlightChange, className } = props
  const multiple = props.multiple === true
  const [values, setValues] = useControllableState<string[]>({
    value: props.value === undefined ? undefined : [props.value].flat(),
    defaultValue: [props.defaultValue ?? []].flat(),
    onChange: (next) => (multiple ? (props.onValueChange as MultipleProps['onValueChange'])?.(next) : (props.onValueChange as SingleProps['onValueChange'])?.(next[0] ?? '')),
  })
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const id = useId()
  const s = sizes[size]

  const isDisabled = (i: number) => !!options[i]?.disabled
  const roving = useRovingFocus({ count: options.length, isDisabled })
  const firstPicked = options.findIndex((o) => values.includes(o.value) && !o.disabled)
  const first = options.findIndex((o) => !o.disabled)

  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false), open)

  const { active, getItem } = roving
  useEffect(() => {
    if (open) getItem(active)?.focus()
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const openList = () => {
    roving.setActive(firstPicked >= 0 ? firstPicked : first)
    setOpen(true)
  }
  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) triggerRef.current?.focus()
  }
  const pick = (i: number) => {
    if (isDisabled(i)) return
    const v = options[i].value
    if (multiple) setValues(values.includes(v) ? values.filter((x) => x !== v) : options.map((o) => o.value).filter((x) => x === v || values.includes(x)))
    else {
      setValues([v])
      close(true)
    }
  }

  const typed = useRef({ text: '', timer: 0 })
  const typeahead = (key: string) => {
    const t = typed.current
    window.clearTimeout(t.timer)
    t.text += key.toLowerCase()
    t.timer = window.setTimeout(() => (t.text = ''), 500)
    const from = t.text.length === 1 ? roving.active + 1 : roving.active
    for (let n = 0; n < options.length; n++) {
      const i = (from + n) % options.length
      if (!isDisabled(i) && options[i].label.toLowerCase().startsWith(t.text)) return void roving.getItem(i)?.focus()
    }
  }

  const onListKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close(true)
    } else if (e.key === 'Tab') setOpen(false)
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      pick(roving.active)
    } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) typeahead(e.key)
    else roving.onKeyDown(e)
  }

  const picked = options.filter((o) => values.includes(o.value))
  const summary = picked.length === 0 ? null : picked.length <= 2 ? picked.map((o) => o.label).join(', ') : `${picked.length} selected`

  return (
    <div
      ref={ref}
      className={cn('relative inline-flex w-56 flex-col gap-2', size === 'lg' && 'w-64', className)}
      onBlur={(e) => {
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      <span id={`${id}-label`} className={cn('font-medium leading-none text-cui-fg', s.label, disabled && 'opacity-50')}>
        {label}
      </span>

      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-describedby={description ? `${id}-desc` : undefined}
          onClick={() => (open ? close(false) : openList())}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              openList()
            }
          }}
          className={cn(
            'flex w-full cursor-pointer select-none items-center justify-between gap-2 text-left font-medium leading-none text-cui-fg',
            'transition-[background-color,box-shadow,scale] duration-300 ease-cui-spring active:scale-[0.97] active:duration-100 active:ease-cui-glide',
            'disabled:pointer-events-none disabled:opacity-50',
            variants[variant],
            s.trigger,
          )}
        >
          <span id={`${id}-value`} className={cn('min-w-0 truncate', !summary && 'font-normal text-cui-muted')}>
            {summary ?? placeholder}
          </span>
          <Icon d="m7 15 5 5 5-5M7 9l5-5 5 5" size={s.icon} className="text-cui-muted" />
        </button>

        <div
          id={`${id}-list`}
          role="listbox"
          aria-labelledby={`${id}-label`}
          aria-multiselectable={multiple || undefined}
          tabIndex={-1}
          inert={!open}
          data-open={open || undefined}
          onKeyDown={onListKeyDown}
          className={cn(
            'absolute left-0 top-full z-50 mt-2 max-h-72 w-full origin-top overflow-y-auto bg-cui-raised outline-none ring-1 ring-cui-line',
            'shadow-[0_1px_4px_rgb(var(--cui-shadow-rgb)/0.05),0_8px_24px_-8px_rgb(var(--cui-shadow-rgb)/0.14)]',
            'pointer-events-none -translate-y-1 scale-[0.96] opacity-0 transition-[opacity,scale,translate] duration-150 ease-cui-glide',
            'data-open:pointer-events-auto data-open:translate-y-0 data-open:scale-100 data-open:opacity-100 data-open:duration-300 data-open:ease-cui-spring',
            s.list,
          )}
        >
          {options.map((o, i) => {
            const selected = values.includes(o.value)
            const item = roving.getItemProps(i)
            return (
              <div
                key={o.value}
                ref={item.ref}
                role="option"
                aria-selected={selected}
                aria-disabled={o.disabled || undefined}
                data-active={i === roving.active || undefined}
                tabIndex={item.tabIndex}
                onFocus={() => {
                  if (open && i !== roving.active) onHighlightChange?.(o.value)
                  item.onFocus()
                }}
                onPointerMove={(e) => !o.disabled && e.currentTarget.focus()}
                onClick={() => pick(i)}
                className={cn(
                  'flex cursor-pointer select-none items-center gap-3 text-cui-fg-2 outline-none transition-colors duration-150',
                  'data-active:bg-cui-fill data-active:text-cui-fg aria-selected:text-cui-fg',
                  'aria-disabled:cursor-default aria-disabled:opacity-50',
                  s.item,
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className={cn('truncate leading-4', selected && 'font-medium')}>{o.label}</span>
                  {o.description && <span className="truncate text-[12px] leading-4 text-cui-muted">{o.description}</span>}
                </span>
                <Icon
                  d="M20 6 9 17l-5-5"
                  size={s.icon}
                  className={cn('transition-[opacity,scale] duration-300 ease-cui-spring', selected ? 'scale-100 opacity-100' : 'scale-50 opacity-0')}
                />
              </div>
            )
          })}
        </div>
      </div>

      {description && (
        <span id={`${id}-desc`} className="text-[12px] leading-4 text-cui-muted">
          {description}
        </span>
      )}

      {name && values.map((v) => <input key={v} type="hidden" name={name} value={v} />)}
    </div>
  )
}
