import type { ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

export interface StepItem {
  title: ReactNode
  /** One short line under the title. */
  description?: ReactNode
}

// dot: the numbered circle, in px (24 / 32 / 48). The connector sits 8px clear of each dot.
const sizes = {
  sm: { dot: 24, dotClass: 'size-6 text-[12px]', icon: 12, title: 'text-[12px]', description: 'text-[12px]', stack: 'pb-6' },
  md: { dot: 32, dotClass: 'size-8 text-[12px]', icon: 16, title: 'text-[14px]', description: 'text-[12px]', stack: 'pb-8' },
  lg: { dot: 48, dotClass: 'size-12 text-[16px]', icon: 24, title: 'text-[16px]', description: 'text-[14px]', stack: 'pb-12' },
} as const

const GAP = 8

export interface StepperProps {
  steps: readonly StepItem[]
  /** Index of the current step, from 0. Pass steps.length to mark every step done. */
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  orientation?: 'horizontal' | 'vertical'
  size?: keyof typeof sizes
  /** Lets people click a finished step to go back to it. */
  navigable?: boolean
  /** Accessible name for the list, e.g. 'Checkout'. */
  label?: string
  className?: string
}

/**
 * Where someone is in a multi-step flow. Finished steps fill in and draw a check, and the line to
 * the next step fills as they move on. Finished steps can be clicked to go back.
 */
export function Stepper({
  steps,
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  orientation = 'horizontal',
  size = 'md',
  navigable = true,
  label = 'Progress',
  className,
}: StepperProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const s = sizes[size]
  const vertical = orientation === 'vertical'
  // Horizontal lines run from this dot's right edge to the next dot's left edge (steps share the width
  // equally, so the next dot's center is one step-width over); vertical lines drop to the next dot.
  const line = vertical
    ? { left: s.dot / 2 - 1, top: s.dot + GAP, bottom: GAP, width: 2 }
    : { top: s.dot / 2 - 1, left: `calc(50% + ${s.dot / 2 + GAP}px)`, right: `calc(-50% + ${s.dot / 2 + GAP}px)`, height: 2 }

  return (
    <ol aria-label={label} className={cn('flex', vertical ? 'w-fit flex-col' : 'w-full', className)}>
      {steps.map((step, i) => {
        const done = i < value
        const current = i === value
        const last = i === steps.length - 1
        const clickable = navigable && done
        const Tag = clickable ? 'button' : 'div'

        return (
          <li key={i} aria-current={current ? 'step' : undefined} className={cn('relative', vertical ? !last && s.stack : 'min-w-0 flex-1')}>
            {!last && (
              <span aria-hidden="true" className="absolute overflow-hidden rounded-full bg-cui-line" style={line}>
                <span
                  className={cn(
                    'block size-full rounded-full bg-cui-primary transition-[scale] duration-500 ease-cui-glide',
                    vertical ? 'origin-top' : 'origin-left',
                    done ? 'scale-100' : vertical ? 'scale-y-0' : 'scale-x-0',
                  )}
                />
              </span>
            )}

            <Tag
              {...(clickable && { type: 'button' as const, onClick: () => setValue(i) })}
              className={cn(
                'group flex rounded-lg text-left outline-offset-2',
                vertical ? 'items-start gap-3' : 'w-full flex-col items-center gap-2 px-2 text-center',
                clickable && 'cursor-pointer',
              )}
            >
              <span
                data-done={done || undefined}
                data-current={current || undefined}
                className={cn(
                  'relative grid shrink-0 place-items-center rounded-full font-medium leading-none tabular-nums',
                  'bg-cui-fill text-cui-muted transition-[background-color,color,box-shadow,scale] duration-300 ease-cui-spring',
                  'data-current:bg-cui-raised data-current:text-cui-fg data-current:shadow-[inset_0_0_0_2px_var(--cui-fg)]',
                  'data-done:bg-cui-primary data-done:text-cui-on-primary',
                  clickable && 'group-hover:bg-cui-primary-hover group-active:scale-[0.92] group-active:duration-100',
                  s.dotClass,
                )}
              >
                <span className={cn('col-start-1 row-start-1 transition-opacity duration-200', done && 'opacity-0')}>{i + 1}</span>
                <svg
                  viewBox="0 0 24 24"
                  width={s.icon}
                  height={s.icon}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="col-start-1 row-start-1"
                >
                  {/* pathLength=1 lets the dash offset draw the check from 0 to 1, whatever its real length. */}
                  <path
                    d="m5.25 11.75 4.5 4.5 9.5-9.5"
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={done ? 0 : 1}
                    className={cn('transition-[stroke-dashoffset] ease-cui-glide', done ? 'delay-100 duration-300' : 'duration-100')}
                  />
                </svg>
              </span>

              <span className={cn('flex min-w-0 flex-col gap-1', vertical && 'justify-center')} style={vertical ? { minHeight: s.dot } : undefined}>
                <span className={cn('font-medium leading-tight transition-colors duration-200', done || current ? 'text-cui-fg' : 'text-cui-muted', s.title)}>
                  {step.title}
                  {done && <span className="sr-only"> (done)</span>}
                </span>
                {step.description && <span className={cn('leading-snug text-cui-muted', s.description)}>{step.description}</span>}
              </span>
            </Tag>
          </li>
        )
      })}
    </ol>
  )
}
