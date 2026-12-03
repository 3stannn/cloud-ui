import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

export interface RadioOption {
  value: string
  label: ReactNode
  /** A muted line under the label. */
  description?: ReactNode
  disabled?: boolean
}

// The dot is centered in the ring and grows out of nothing when picked.
const sizes = {
  sm: { ring: 'size-3', dot: 'size-1', label: 'gap-2 text-[12px] leading-4', desc: 'text-[12px]', gap: 'gap-2' },
  md: { ring: 'size-4', dot: 'size-2', label: 'gap-2 text-[12px] leading-4', desc: 'text-[12px]', gap: 'gap-3' },
  lg: { ring: 'size-6', dot: 'size-3', label: 'gap-3 text-[16px] leading-6', desc: 'text-[14px] leading-4', gap: 'gap-4' },
} as const

export interface RadioGroupProps {
  options: readonly RadioOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Accessible name for the group, e.g. 'Plan'. */
  label?: string
  orientation?: 'vertical' | 'horizontal'
  size?: keyof typeof sizes
  /** Adds a hidden input so the value submits with a form. */
  name?: string
  disabled?: boolean
  className?: string
}

/**
 * Pick exactly one from a short list. The dot pops in with a spring.
 * One Tab stop for the group; arrow keys move and pick, like native radios.
 */
export function RadioGroup({
  options,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  label,
  orientation = 'vertical',
  size = 'md',
  name,
  disabled,
  className,
}: RadioGroupProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const id = useId()
  const s = sizes[size]

  const enabled = options.map((o, i) => (o.disabled || disabled ? -1 : i)).filter((i) => i >= 0)
  const current = options.findIndex((o) => o.value === value)
  const tabStop = enabled.includes(current) ? current : enabled[0]

  const onKeyDown = (e: KeyboardEvent) => {
    if (!enabled.length) return
    const at = Math.max(0, enabled.indexOf(current))
    let next: number
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = enabled[(at + 1) % enabled.length]
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = enabled[(at - 1 + enabled.length) % enabled.length]
    else return
    e.preventDefault()
    setValue(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-orientation={orientation}
      aria-disabled={disabled || undefined}
      onKeyDown={onKeyDown}
      className={cn('flex', orientation === 'vertical' ? 'flex-col' : 'flex-row flex-wrap', orientation === 'vertical' ? s.gap : 'gap-x-6 gap-y-3', className)}
    >
      {options.map((o, i) => {
        const checked = o.value === value
        const off = disabled || o.disabled
        const descId = o.description ? `${id}-${i}` : undefined
        return (
          <label
            key={o.value}
            className={cn('group flex cursor-pointer select-none items-start font-medium text-cui-fg', s.label, off && 'pointer-events-none opacity-50')}
          >
            <button
              ref={(el) => {
                refs.current[i] = el
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-describedby={descId}
              disabled={off}
              tabIndex={i === tabStop ? 0 : -1}
              data-checked={checked || undefined}
              onClick={() => setValue(o.value)}
              className={cn(
                // Nudged to sit on the first line of a 16px line-height label.
                'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full bg-cui-raised shadow-[inset_0_0_0_1px_var(--cui-line-strong)]',
                size === 'sm' && 'my-0.5',
                'group-hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--cui-line-strong),var(--cui-fg)_22%)]',
                'data-checked:bg-cui-primary data-checked:shadow-none',
                'transition-[background-color,box-shadow,scale] duration-300 ease-cui-spring active:scale-[0.88] active:duration-100 active:ease-cui-glide',
                s.ring,
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'rounded-full bg-cui-on-primary transition-[scale] ease-cui-spring',
                  checked ? 'scale-100 duration-400' : 'scale-0 duration-150',
                  s.dot,
                )}
              />
            </button>
            <span className="flex min-w-0 flex-col gap-1">
              {o.label}
              {o.description && (
                <span id={descId} className={cn('font-normal text-cui-muted', s.desc)}>
                  {o.description}
                </span>
              )}
            </span>
          </label>
        )
      })}
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  )
}
