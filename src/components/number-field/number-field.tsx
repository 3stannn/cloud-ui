import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

// Heights match Button. The steppers sit 4px in from the edge, so their radius is the field's minus 4px.
const sizes = {
  sm: { wrap: 'h-6 w-24 rounded-lg p-1', btn: 'size-4 rounded-sm', input: 'text-[12px]', icon: 16 },
  md: { wrap: 'h-8 w-32 rounded-lg p-1', btn: 'size-6 rounded-sm', input: 'text-[12px]', icon: 16 },
  lg: { wrap: 'h-12 w-40 rounded-xl p-1', btn: 'size-10 rounded-lg', input: 'text-[16px]', icon: 16 },
} as const

const variants = {
  soft: 'bg-cui-fill has-focus-visible:bg-cui-fill-hover has-[input:focus]:shadow-[0_0_0_4px_color-mix(in_oklab,var(--cui-fg)_9%,transparent)]',
  outline:
    'bg-cui-raised shadow-[inset_0_0_0_1px_var(--cui-line-strong)] has-[input:focus]:shadow-[inset_0_0_0_1px_var(--cui-line-strong),0_0_0_4px_color-mix(in_oklab,var(--cui-fg)_9%,transparent)]',
} as const

export interface NumberFieldProps {
  value?: number
  defaultValue?: number
  /** Called with the new value and which way it went: 1 up, −1 down. */
  onValueChange?: (value: number, direction: 1 | -1) => void
  min?: number
  max?: number
  /** Arrow keys and the buttons move by this; Shift+arrow moves by ten of it. */
  step?: number
  /** How the number shows while not being typed in, e.g. { style: 'currency', currency: 'USD' }. */
  format?: Intl.NumberFormatOptions
  /** Accessible name, e.g. 'Quantity'. */
  label?: string
  size?: keyof typeof sizes
  variant?: keyof typeof variants
  name?: string
  disabled?: boolean
  className?: string
}

const decimals = (n: number) => (String(n).split('.')[1] ?? '').length

/**
 * A number input with minus and plus on either side. Hold a button to keep counting.
 * Type a number, or use the arrow keys (Shift for bigger steps) and Home/End for min/max.
 */
export function NumberField({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  format,
  label,
  size = 'md',
  variant = 'soft',
  name,
  disabled,
  className,
}: NumberFieldProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue })
  // While typing, the field shows the raw text; it's parsed and clamped on Enter or blur.
  const [draft, setDraft] = useState<string | null>(null)
  const latest = useRef(value)
  latest.current = value
  const s = sizes[size]

  const clamp = (n: number) => {
    const places = Math.max(decimals(step), decimals(min === -Infinity ? 0 : min))
    return Number(Math.min(max, Math.max(min, n)).toFixed(places))
  }
  const set = (n: number) => {
    const next = clamp(n)
    const prev = latest.current
    latest.current = next
    if (next === prev) return
    setValue(next)
    onValueChange?.(next, next > prev ? 1 : -1)
  }
  const nudge = (dir: 1 | -1, times = 1) => set(latest.current + dir * step * times)

  const commit = () => {
    if (draft === null) return
    const n = Number(draft.replace(/[^\d.-]/g, ''))
    if (draft.trim() !== '' && Number.isFinite(n)) set(n)
    setDraft(null)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      commit()
      nudge(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey ? 10 : 1)
    } else if (e.key === 'Home' && min > -Infinity) {
      e.preventDefault()
      set(min)
    } else if (e.key === 'End' && max < Infinity) {
      e.preventDefault()
      set(max)
    } else if (e.key === 'Enter') commit()
  }

  // Press and hold: one step now, then repeat after a pause, getting quicker.
  const hold = useRef(0)
  const stopHold = () => window.clearTimeout(hold.current)
  useEffect(() => stopHold, [])
  const startHold = (dir: 1 | -1) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    e.preventDefault() // keep focus where it is
    commit()
    nudge(dir)
    let delay = 400
    const tick = () => {
      const before = latest.current
      nudge(dir)
      if (latest.current === before) return // hit min or max
      delay = Math.max(48, delay * 0.8)
      hold.current = window.setTimeout(tick, delay)
    }
    hold.current = window.setTimeout(tick, delay)
  }

  const shown = draft ?? (format ? new Intl.NumberFormat(undefined, format).format(value) : String(value))

  const stepper = (dir: 1 | -1) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={dir > 0 ? 'Increase' : 'Decrease'}
      disabled={disabled || (dir > 0 ? value >= max : value <= min)}
      onPointerDown={startHold(dir)}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center text-cui-fg-2 hover:bg-cui-fill hover:text-cui-fg',
        'transition-[background-color,color,scale] duration-300 ease-cui-spring active:scale-[0.85] active:duration-100 active:ease-cui-glide',
        'disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent',
        s.btn,
      )}
    >
      <svg viewBox="0 0 24 24" width={s.icon} height={s.icon} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
        <path d={dir > 0 ? 'M5 12h14M12 5v14' : 'M5 12h14'} />
      </svg>
    </button>
  )

  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center transition-[background-color,box-shadow] duration-200 ease-cui-glide',
        disabled && 'pointer-events-none opacity-50',
        variants[variant],
        s.wrap,
        className,
      )}
    >
      {stepper(-1)}
      <input
        type="text"
        inputMode="decimal"
        role="spinbutton"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={min > -Infinity ? min : undefined}
        aria-valuemax={max < Infinity ? max : undefined}
        disabled={disabled}
        value={shown}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={commit}
        onKeyDown={onKeyDown}
        className={cn('min-w-0 flex-1 bg-transparent text-center font-medium tabular-nums leading-none text-cui-fg outline-none', s.input)}
      />
      {stepper(1)}
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  )
}
