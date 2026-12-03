import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { useIndicator } from '@/hooks/use-indicator'
import { cn } from '@/lib/cn'

export interface TabItem {
  value: string
  label: ReactNode
  /** What shows under the tabs while this one is picked. */
  content?: ReactNode
  disabled?: boolean
}

// underline: a 2px bar glides under the picked tab, on a hairline.
// soft: a raised pill glides inside a filled track (pill radius = track − 4px padding).
// ghost: no track; a gray pill glides behind the picked tab.
const variants = {
  underline: { list: 'gap-4 shadow-[inset_0_-1px_0_var(--cui-line)]', tab: 'px-0', indicator: 'top-auto! bottom-0 h-0.5! rounded-full bg-cui-fg' },
  soft: { list: 'bg-cui-fill p-1', tab: '', indicator: 'bg-cui-raised shadow-cui-pill' },
  ghost: { list: 'gap-1', tab: '', indicator: 'bg-cui-fill' },
} as const

const sizes = {
  sm: { tab: 'h-6 px-2 text-[12px]', track: 'rounded-lg', pill: 'rounded-sm', ghost: 'rounded-lg' },
  md: { tab: 'h-8 px-3 text-[12px]', track: 'rounded-xl', pill: 'rounded-lg', ghost: 'rounded-lg' },
  lg: { tab: 'h-12 px-4 text-[16px]', track: 'rounded-2xl', pill: 'rounded-xl', ghost: 'rounded-xl' },
} as const

export interface TabsProps {
  items: readonly TabItem[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Accessible name for the tab list, e.g. 'Account'. */
  label?: string
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  className?: string
  /** Goes on the panel under the tabs. */
  panelClassName?: string
}

/**
 * Switch between views in the same place. The indicator glides to the picked tab and the panel
 * fades up. Arrow keys move and pick; Home and End jump to the ends.
 */
export function Tabs({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  label,
  variant = 'underline',
  size = 'md',
  className,
  panelClassName,
}: TabsProps) {
  const first = items.find((t) => !t.disabled)?.value ?? ''
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue: defaultValue ?? first, onChange: onValueChange })
  const { containerRef, rect, animate } = useIndicator<HTMLDivElement>(value, `${variant}-${size}`)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const id = useId()
  const v = variants[variant]
  const s = sizes[size]
  const current = items.findIndex((t) => t.value === value)
  const active = items[current]

  const onKeyDown = (e: KeyboardEvent) => {
    const enabled = items.map((t, i) => (t.disabled ? -1 : i)).filter((i) => i >= 0)
    if (!enabled.length) return
    const at = Math.max(0, enabled.indexOf(current))
    let next: number
    if (e.key === 'ArrowRight') next = enabled[(at + 1) % enabled.length]
    else if (e.key === 'ArrowLeft') next = enabled[(at - 1 + enabled.length) % enabled.length]
    else if (e.key === 'Home') next = enabled[0]
    else if (e.key === 'End') next = enabled[enabled.length - 1]
    else return
    e.preventDefault()
    setValue(items[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <div
        ref={containerRef}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className={cn('relative flex w-fit max-w-full select-none overflow-x-auto', v.list, variant === 'soft' && s.track)}
      >
        <span
          aria-hidden="true"
          data-keep-motion=""
          className={cn(
            'absolute left-0 top-0',
            variant === 'soft' && s.pill,
            variant === 'ghost' && s.ghost,
            v.indicator,
            animate && 'transition-[translate,width] duration-400 ease-cui-spring',
          )}
          style={rect ? { width: rect.width, height: rect.height, translate: `${rect.x}px ${variant === 'underline' ? 0 : rect.y}px` } : { opacity: 0 }}
        />
        {items.map((t, i) => {
          const selected = t.value === value
          return (
            <button
              key={t.value}
              ref={(el) => {
                refs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={selected}
              aria-controls={`${id}-panel`}
              data-indicator-key={t.value}
              disabled={t.disabled}
              tabIndex={selected ? 0 : -1}
              onClick={() => setValue(t.value)}
              className={cn(
                'relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-medium leading-none',
                'transition-colors duration-200 focus-visible:outline-offset-0 disabled:cursor-default disabled:opacity-50',
                selected ? 'text-cui-fg' : 'text-cui-muted hover:text-cui-fg',
                variant === 'soft' ? s.pill : variant === 'ghost' ? s.ghost : '',
                s.tab,
                v.tab,
              )}
            >
              {t.label}
            </button>
          )
        })}
      </div>

      {active?.content !== undefined && (
        <div
          key={active.value}
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${current}`}
          tabIndex={0}
          className={cn('animate-cui-fade-up rounded-lg text-[14px] text-cui-fg-2 outline-offset-2', panelClassName)}
        >
          {active.content}
        </div>
      )}
    </div>
  )
}
