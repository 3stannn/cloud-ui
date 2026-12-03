import type { ComponentProps, ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

const sizes = {
  sm: { box: 'size-3 rounded-xs', icon: 8, label: 'gap-2 text-[12px]' },
  md: { box: 'size-4 rounded-sm', icon: 12, label: 'gap-2 text-[12px]' },
  lg: { box: 'size-6 rounded-lg', icon: 16, label: 'gap-3 text-[16px]' },
} as const

export interface CheckboxProps extends Omit<ComponentProps<'button'>, 'value' | 'defaultValue' | 'onChange' | 'children'> {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  /** Shows a dash instead of a check, e.g. for "select all" when only some are picked. Clicking still sets checked. */
  indeterminate?: boolean
  size?: keyof typeof sizes
  /** Text shown to the right of the box; clicking it toggles too. Without it, pass aria-label. */
  children?: ReactNode
  /** Adds a hidden input that submits `value` (default "on") with a form while checked. */
  name?: string
  value?: string
}

/** A square checkbox. The check draws itself in when ticked. */
export function Checkbox({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  indeterminate = false,
  size = 'md',
  children,
  name,
  value = 'on',
  disabled,
  className,
  onClick,
  ...props
}: CheckboxProps) {
  const [checked, setChecked] = useControllableState({ value: checkedProp, defaultValue: defaultChecked, onChange: onCheckedChange })
  const s = sizes[size]
  const on = checked || indeterminate

  const control = (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      data-checked={on || undefined}
      disabled={disabled}
      onClick={(e) => {
        onClick?.(e)
        if (!e.defaultPrevented) setChecked(indeterminate ? true : !checked)
      }}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center text-cui-on-primary',
        'bg-cui-raised shadow-[inset_0_0_0_1px_var(--cui-line-strong)] hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--cui-line-strong),var(--cui-fg)_22%)]',
        'data-checked:bg-cui-primary data-checked:shadow-none data-checked:hover:bg-cui-primary-hover',
        'transition-[background-color,box-shadow,scale] duration-300 ease-cui-spring active:scale-[0.88] active:duration-100 active:ease-cui-glide',
        'disabled:pointer-events-none disabled:opacity-50',
        s.box,
        !children && className,
      )}
      {...props}
    >
      <svg viewBox="0 0 24 24" width={s.icon} height={s.icon} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {/* pathLength=1 lets the dash offset draw each mark from 0 to 1, whatever its real length. */}
        {/* Optically centered: the check's weight sits in its lower corner, so it's raised 0.75 and nudged right 0.25. */}
        <path
          d="m5.25 11.75 4.5 4.5 9.5-9.5"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={checked && !indeterminate ? 0 : 1}
          className={cn('transition-[stroke-dashoffset] ease-cui-glide', checked && !indeterminate ? 'duration-300' : 'duration-100')}
        />
        <path
          d="M6 12h12"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={indeterminate ? 0 : 1}
          className={cn('transition-[stroke-dashoffset] ease-cui-glide', indeterminate ? 'duration-200' : 'duration-100')}
        />
      </svg>
    </button>
  )

  const hidden = name && checked ? <input type="hidden" name={name} value={value} /> : null

  if (!children) {
    return hidden ? (
      <>
        {control}
        {hidden}
      </>
    ) : (
      control
    )
  }

  return (
    <label className={cn('inline-flex cursor-pointer select-none items-center font-medium leading-none text-cui-fg', disabled && 'pointer-events-none', s.label, className)}>
      {control}
      <span className={cn(disabled && 'opacity-50')}>{children}</span>
      {hidden}
    </label>
  )
}
