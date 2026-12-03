import { useLayoutEffect, useRef, useState, type ChangeEvent, type ComponentProps } from 'react'
import { cn } from '@/lib/cn'

// Radii match Input. Padding grows with the size; `line` is the line height, used to cap auto-grow.
const sizes = {
  sm: { width: 'w-56', box: 'rounded-lg px-2 py-1 text-[12px] leading-4', line: 16, pad: 8 },
  md: { width: 'w-64', box: 'rounded-lg px-3 py-2 text-[12px] leading-4', line: 16, pad: 16 },
  lg: { width: 'w-80', box: 'rounded-xl px-4 py-3 text-[16px] leading-6', line: 24, pad: 24 },
} as const

// Same fills and gray focus halo as Input.
const variants = {
  soft: 'bg-cui-fill hover:bg-cui-fill-hover focus:bg-cui-fill-hover focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--cui-fg)_9%,transparent)]',
  outline:
    'bg-cui-raised shadow-[inset_0_0_0_1px_var(--cui-line-strong)] focus:shadow-[inset_0_0_0_1px_var(--cui-line-strong),0_0_0_4px_color-mix(in_oklab,var(--cui-fg)_9%,transparent)]',
} as const

export interface TextareaProps extends Omit<ComponentProps<'textarea'>, 'size'> {
  size?: keyof typeof sizes
  variant?: keyof typeof variants
  /** Grow with the text, from `rows` up to `maxRows`, instead of scrolling. */
  autoGrow?: boolean
  maxRows?: number
  /** Shows "12 / 280" under the field. Needs maxLength. */
  showCount?: boolean
}

/** A multi-line text field that grows as you type. Set a width with className, e.g. 'w-full'. */
export function Textarea({
  size = 'md',
  variant = 'soft',
  autoGrow = true,
  rows = 3,
  maxRows = 8,
  showCount = false,
  maxLength,
  value,
  defaultValue,
  onChange,
  className,
  ...props
}: TextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [length, setLength] = useState(() => String(value ?? defaultValue ?? '').length)
  const s = sizes[size]

  const fit = () => {
    const el = ref.current
    if (!el || !autoGrow) return
    el.style.height = 'auto'
    const max = maxRows * s.line + s.pad
    el.style.height = `${Math.min(el.scrollHeight, max)}px`
    el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden'
  }

  useLayoutEffect(fit, [value, autoGrow, maxRows, size]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setLength(e.target.value.length)
    fit()
    onChange?.(e)
  }

  const field = (
    <textarea
      ref={ref}
      rows={rows}
      maxLength={maxLength}
      value={value}
      defaultValue={defaultValue}
      onChange={handleChange}
      className={cn(
        'block min-w-0 resize-none outline-none font-medium text-cui-fg placeholder:font-normal placeholder:text-cui-muted',
        'transition-[background-color,box-shadow] duration-200 ease-cui-glide',
        'disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        s.box,
        showCount && maxLength !== undefined ? 'w-full' : [s.width, className],
      )}
      {...props}
    />
  )

  if (!showCount || maxLength === undefined) return field

  return (
    <div className={cn('inline-flex flex-col gap-1', s.width, className)}>
      {field}
      <span aria-live="polite" className={cn('self-end text-[12px] tabular-nums', length >= maxLength ? 'text-cui-fg' : 'text-cui-muted')}>
        {length} / {maxLength}
      </span>
    </div>
  )
}
