import type { ComponentProps, CSSProperties, ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

// Track and thumb are both pills, so their corners stay concentric at any size.
// `run` is the room the thumb has to travel in: track width minus the padding on each side.
// In rem like the track, so it stays flush whatever the root font size.
// Every track is 3:2 (width:height) so the sizes read as one shape scaled, not stretched.
const sizes = {
  sm: { track: 'h-4 w-6 p-0.5', thumb: 'size-3 group-active:w-4', run: '1.25rem', label: 'gap-2 text-[12px]' },
  md: { track: 'h-6 w-9 p-1', thumb: 'size-4 group-active:w-5', run: '1.75rem', label: 'gap-2 text-[12px]' },
  lg: { track: 'h-8 w-12 p-1', thumb: 'size-6 group-active:w-8', run: '2.5rem', label: 'gap-3 text-[16px]' },
} as const

export interface ToggleProps extends Omit<ComponentProps<'button'>, 'value' | 'defaultValue' | 'onChange' | 'children'> {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  size?: keyof typeof sizes
  /** Text shown to the right of the switch; clicking it toggles too. Without it, pass aria-label. */
  children?: ReactNode
  /** Adds a hidden input that submits "on" with a form while checked, like a checkbox. */
  name?: string
}

/**
 * An on/off switch. The thumb stretches while pressed and springs across on release.
 * Space and Enter toggle it from the keyboard.
 */
export function Toggle({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  size = 'md',
  children,
  name,
  disabled,
  className,
  onClick,
  ...props
}: ToggleProps) {
  const [checked, setChecked] = useControllableState({ value: checkedProp, defaultValue: defaultChecked, onChange: onCheckedChange })
  const s = sizes[size]

  const control = (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-checked={checked || undefined}
      disabled={disabled}
      onClick={(e) => {
        onClick?.(e)
        if (!e.defaultPrevented) setChecked(!checked)
      }}
      style={{ '--run': s.run } as CSSProperties}
      className={cn(
        'group inline-flex shrink-0 cursor-pointer items-center rounded-full',
        'bg-cui-line-strong transition-[background-color] duration-300 ease-cui-glide hover:bg-[color-mix(in_oklab,var(--cui-line-strong),var(--cui-fg)_10%)]',
        // On, the track takes the primary color, like a checked Checkbox: black in light themes, white in dark ones.
        'data-checked:bg-cui-primary data-checked:hover:bg-cui-primary-hover',
        'disabled:pointer-events-none disabled:opacity-50',
        s.track,
        !children && className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        // When on, slide so the thumb's right edge meets the end of the run; % is the thumb's own width,
        // so it stays flush while it stretches.
        style={{ translate: checked ? 'calc(var(--run) - 100%) 0' : '0 0' }}
        className={cn(
          // White while off; on, it takes the color that reads on primary, so it stays visible in dark themes.
          'block rounded-full bg-white group-data-checked:bg-cui-on-primary shadow-[0_1px_2px_rgb(0_0_0/0.18),0_2px_6px_-1px_rgb(0_0_0/0.14)]',
          'transition-[translate,width,background-color] duration-300 ease-cui-spring group-active:duration-150 group-active:ease-cui-glide',
          s.thumb,
        )}
      />
    </button>
  )

  const hidden = name && checked ? <input type="hidden" name={name} value="on" /> : null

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
    <label
      className={cn(
        'inline-flex cursor-pointer select-none items-center font-medium leading-none text-cui-fg',
        disabled && 'pointer-events-none',
        s.label,
        className,
      )}
    >
      {control}
      <span className={cn(disabled && 'opacity-50')}>{children}</span>
      {hidden}
    </label>
  )
}
