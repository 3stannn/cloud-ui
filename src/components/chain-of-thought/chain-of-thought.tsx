import { createContext, useContext, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { DotMatrixLoader, type DotMatrixPattern } from '@/components/dot-matrix-loader/dot-matrix-loader'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'
import './chain-of-thought.css'

const ChainContext = createContext<{ pattern: DotMatrixPattern }>({ pattern: 'spin' })

const stroke = {
  viewBox: '0 0 24 24',
  width: 16,
  height: 16,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

/* ───────── Chain of Thought ───────── */

export interface ChainOfThoughtProps extends Omit<ComponentProps<'div'>, 'onToggle'> {
  /** The model is still working: the heading shows the dot matrix and a passing light. */
  thinking?: boolean
  /** Seconds spent thinking, for "Thought for 2s". Measured by itself from `thinking` when left out. */
  duration?: number
  /** Replaces the heading text ("Thinking", "Thought for 2s"). */
  label?: ReactNode
  /** The model's own words before its steps, shown above them. */
  reasoning?: ReactNode
  /** The dot matrix pattern used in the heading and on the active step. */
  pattern?: DotMatrixPattern
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** ChainOfThoughtStep elements, in order. */
  children?: ReactNode
}

/**
 * An agent's reasoning, as it happens: a heading that thinks in dots, the model's words, then each step
 * it takes (a file read, a tool call, an edit) with a mark for where it stands. Steps fade in as they
 * arrive, so it can be fed straight from a stream. The heading opens and closes the whole chain.
 *
 *   <ChainOfThought thinking reasoning="Checking the layout first.">
 *     <ChainOfThoughtStep status="done" label="Read app/layout.tsx" />
 *     <ChainOfThoughtStep status="active" label="Creating app/login/page.tsx" />
 *   </ChainOfThought>
 */
export function ChainOfThought({
  thinking = false,
  duration,
  label,
  reasoning,
  pattern = 'spin',
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  className,
  children,
  ...props
}: ChainOfThoughtProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const id = useId()

  // Time the thinking, so the heading can say how long it took.
  const started = useRef<number | null>(null)
  const [measured, setMeasured] = useState<number>()
  useEffect(() => {
    if (thinking) {
      started.current = Date.now()
      setMeasured(undefined)
    } else if (started.current !== null) {
      setMeasured(Math.max(1, Math.round((Date.now() - started.current) / 1000)))
      started.current = null
    }
  }, [thinking])

  const seconds = duration ?? measured
  const heading = label ?? (thinking ? 'Thinking' : seconds !== undefined ? `Thought for ${seconds}s` : 'Thought')

  return (
    <ChainContext.Provider value={{ pattern }}>
      <div data-thinking={thinking || undefined} data-open={open || undefined} className={cn('flex w-full flex-col font-sans', className)} {...props}>
        <button
          type="button"
          id={`${id}-trigger`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => setOpen(!open)}
          className="flex h-8 w-fit cursor-pointer select-none items-center gap-2 rounded-lg text-[14px] font-medium text-cui-muted outline-none transition-colors duration-150 hover:text-cui-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cui-accent"
        >
          {thinking && <DotMatrixLoader size="sm" pattern={pattern} label="Thinking" />}
          <span className={cn(thinking && 'cui-chain-shimmer')}>{heading}</span>
          <span aria-hidden="true" className={cn('flex transition-[rotate] duration-300 ease-cui-spring', open && 'rotate-180')}>
            <svg {...stroke}>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>

        {/* Rows animate 0fr → 1fr, so the chain opens to its natural height without measuring. */}
        <div
          id={`${id}-panel`}
          role="region"
          aria-labelledby={`${id}-trigger`}
          inert={!open}
          className={cn(
            'grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-200 ease-cui-glide',
            open && 'grid-rows-[1fr] opacity-100 duration-300',
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div className={cn('flex flex-col gap-4 pt-2 transition-[translate] duration-300 ease-cui-glide', !open && '-translate-y-2')}>
              {reasoning && <p className="m-0 text-[14px] leading-normal text-cui-fg-2">{reasoning}</p>}
              {children && <ol className="m-0 flex list-none flex-col p-0">{children}</ol>}
            </div>
          </div>
        </div>
      </div>
    </ChainContext.Provider>
  )
}

/* ───────── Step ───────── */

export type ChainOfThoughtStatus = 'pending' | 'active' | 'done' | 'error'

export interface ChainOfThoughtStepProps extends Omit<ComponentProps<'li'>, 'title'> {
  /** What the step is, e.g. "Read app/layout.tsx". */
  label: ReactNode
  /** A quieter line under the label, e.g. what the step found. */
  detail?: ReactNode
  /** pending: not started. active: running now, marked by the dot matrix. done: a check. error: a cross. */
  status?: ChainOfThoughtStatus
  /** Replaces the mark for done and pending steps, e.g. a file or a terminal icon. */
  icon?: ReactNode
}

export function ChainOfThoughtStep({ label, detail, status = 'done', icon, className, ...props }: ChainOfThoughtStepProps) {
  const { pattern } = useContext(ChainContext)

  const mark =
    status === 'active' ? (
      <DotMatrixLoader size="sm" pattern={pattern} label={typeof label === 'string' ? label : 'Working'} />
    ) : status === 'error' ? (
      <svg {...stroke}>
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    ) : (
      (icon ??
      (status === 'done' ? (
        <svg {...stroke}>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      ) : (
        <span className="size-2 rounded-full bg-cui-line" />
      )))
    )

  return (
    <li
      data-status={status}
      aria-current={status === 'active' ? 'step' : undefined}
      className={cn(
        'group/step relative flex gap-2',
        // Each step fades and rises in as it arrives.
        'transition-[opacity,translate] duration-300 ease-cui-glide starting:translate-y-2 starting:opacity-0',
        className,
      )}
      {...props}
    >
      <span className="relative flex w-6 shrink-0 justify-center">
        <span className={cn('flex h-6 items-center text-cui-muted', status === 'error' && 'text-cui-fg', status === 'pending' && 'opacity-50')}>{mark}</span>
        {/* The line down to the next step. */}
        <span aria-hidden="true" className="absolute bottom-0 left-1/2 top-6 w-px -translate-x-1/2 bg-cui-line group-last/step:hidden" />
      </span>
      <span className="flex min-w-0 flex-col pb-4 group-last/step:pb-0">
        <span
          className={cn(
            'text-[14px] leading-6 font-medium text-cui-fg',
            status === 'pending' && 'text-cui-muted',
            status === 'active' && 'cui-chain-shimmer',
          )}
        >
          {label}
        </span>
        {detail && <span className="text-[12px] leading-normal text-cui-muted">{detail}</span>}
      </span>
    </li>
  )
}
