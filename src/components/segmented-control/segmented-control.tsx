import type { KeyboardEvent, ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { useIndicator } from '@/hooks/use-indicator'
import { cn } from '@/lib/cn'

export interface SegmentedOption<T extends string = string> {
  value: T
  label: ReactNode
  disabled?: boolean
}

// Heights match Button, so it lines up in a row with one. The pill sits 4px in from the edge,
// so its radius is the track's minus 4px and the corners stay concentric.
const sizes = {
  sm: { track: 'h-6 rounded-lg', item: 'px-2 text-[12px] rounded-sm', pill: 'rounded-sm' },
  md: { track: 'h-8 rounded-lg', item: 'px-3 text-[12px] rounded-sm', pill: 'rounded-sm' },
  lg: { track: 'h-12 rounded-xl', item: 'px-4 text-[16px] rounded-lg', pill: 'rounded-lg' },
} as const

// soft: the options sit in a filled track. ghost: no track, the pill floats on whatever is behind it,
// like a toggle row inside a card.
const variants = {
  soft: 'bg-cui-fill',
  ghost: 'bg-transparent',
} as const

export interface SegmentedControlProps<T extends string = string> {
  options: readonly SegmentedOption<T>[]
  value?: T
  defaultValue?: T
  onValueChange?: (value: T) => void
  /** Accessible name for the group, e.g. 'Theme'. */
  label?: string
  size?: keyof typeof sizes
  variant?: keyof typeof variants
  shape?: 'rounded' | 'pill'
  /** Adds a hidden input so the value submits with a form. */
  name?: string
  disabled?: boolean
  /** Goes on the track. Set a width (e.g. 'w-full') and the options share it equally. */
  className?: string
}

/**
 * Pick one of a few options laid side by side. A raised pill glides to the picked one.
 * Arrow keys move and pick, Home and End jump to the ends.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  label,
  size = 'md',
  variant = 'soft',
  shape = 'rounded',
  name,
  disabled,
  className,
}: SegmentedControlProps<T>) {
  const firstEnabled = options.find((o) => !o.disabled)?.value
  const [value, setValue] = useControllableState<T | undefined>({
    value: valueProp,
    defaultValue: defaultValue ?? firstEnabled,
    onChange: (v) => v !== undefined && onValueChange?.(v),
  })
  const { containerRef, rect, animate } = useIndicator<HTMLDivElement>(value ?? null, `${variant}-${size}-${shape}`)
  const s = sizes[size]
  const pill = shape === 'pill'
  const current = options.findIndex((o) => o.value === value)

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0)
    if (!enabled.length) return
    const at = Math.max(0, enabled.indexOf(current))
    let next: number
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = enabled[(at + 1) % enabled.length]
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = enabled[(at - 1 + enabled.length) % enabled.length]
    else if (e.key === 'Home') next = enabled[0]
    else if (e.key === 'End') next = enabled[enabled.length - 1]
    else return
    e.preventDefault()
    setValue(options[next].value)
    containerRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus()
  }

  // Only the picked option is a Tab stop; with nothing picked, the first enabled one is.
  const tabStop = current >= 0 && !options[current].disabled ? current : options.findIndex((o) => !o.disabled)

  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={cn(
        'relative inline-flex shrink-0 select-none p-1',
        variants[variant],
        'aria-disabled:pointer-events-none aria-disabled:opacity-50',
        s.track,
        pill && 'rounded-full',
        className,
      )}
    >
      <span
        aria-hidden="true"
        data-keep-motion=""
        className={cn('absolute left-0 top-0 bg-cui-raised shadow-cui-pill', s.pill, pill && 'rounded-full', animate && 'transition-[translate,width] duration-400 ease-cui-spring')}
        style={rect ? { width: rect.width, height: rect.height, translate: `${rect.x}px ${rect.y}px` } : { opacity: 0 }}
      />
      {options.map((o, i) => {
        const checked = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={checked}
            data-indicator-key={o.value}
            disabled={disabled || o.disabled}
            tabIndex={i === tabStop ? 0 : -1}
            onClick={() => setValue(o.value)}
            onKeyDown={onKeyDown}
            className={cn(
              'relative inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-medium leading-none',
              'transition-colors duration-200 focus-visible:outline-offset-0 disabled:cursor-default disabled:opacity-50',
              checked ? 'text-cui-fg' : 'text-cui-muted hover:text-cui-fg',
              s.item,
              pill && 'rounded-full',
            )}
          >
            {o.label}
          </button>
        )
      })}
      {name && <input type="hidden" name={name} value={value ?? ''} />}
    </div>
  )
}
