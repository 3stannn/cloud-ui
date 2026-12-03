import { useLayoutEffect, useRef, useState, type ComponentProps, type MouseEventHandler, type ReactNode } from 'react'
import { Badge } from '@/components/badge/badge'
import { RimButton } from '@/components/rim-button/rim-button'
import { ThemeScope } from '@/hooks/use-theme'
import { cn } from '@/lib/cn'

export interface PricingCardProps extends Omit<ComponentProps<'article'>, 'title'> {
  /** The plan's name, e.g. Pro. */
  name: ReactNode
  /** One line under the name. */
  description?: ReactNode
  /** The price as shown, e.g. $19.99. */
  price: ReactNode
  /** What the price is per, next to it, e.g. per month. */
  period?: ReactNode
  /** A small label beside the name, e.g. Popular. */
  badge?: ReactNode
  /** What the plan includes, one line each, with a check in front. */
  features?: ReactNode[]
  /** The button's label. Leave it out for a card with no button. */
  action?: ReactNode
  onAction?: MouseEventHandler<HTMLButtonElement>
  /** A line under the button, e.g. No card needed. */
  note?: ReactNode
  /** Turns the card to the opposite theme of what's around it, with a soft glow along the top. */
  featured?: boolean
}

/**
 * A plan with its price, what it includes and a button. Text sits 24px in and the button 8px in,
 * so the button's corners are the card's minus 8.
 */
export function PricingCard({
  name,
  description,
  price,
  period,
  badge,
  features = [],
  action,
  onAction,
  note,
  featured = false,
  className,
  ...props
}: PricingCardProps) {
  const card = (
    <article
      className={cn('relative isolate flex flex-col overflow-hidden rounded-cui-card p-2', !featured && 'bg-cui-surface', className)}
      {...props}
    >
      {featured && (
        // A soft glow along the top edge, with a faint highlight line, in the card's text color.
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-32 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--cui-fg)_22%,transparent),transparent_70%)] before:absolute before:inset-x-8 before:top-0 before:h-px before:bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--cui-fg)_55%,transparent),transparent)]"
        />
      )}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[16px] leading-tight font-bold">{name}</h3>
          {badge && <Badge>{badge}</Badge>}
        </div>
        {description && <p className="mt-1 text-[12px] text-cui-muted">{description}</p>}
        <p className="mt-6 flex items-baseline gap-2">
          <span className="text-[32px] leading-none font-extrabold tracking-[-0.04em]">{price}</span>
          {period && <span className="text-[12px] text-cui-muted">{period}</span>}
        </p>
        {features.length > 0 && (
          <ul className="mt-6 grid gap-3 border-t border-cui-line pt-6">
            {features.map((feature, i) => (
              <li key={i} className="flex items-center gap-2 text-[12px] text-cui-fg-2">
                <Check />
                {feature}
              </li>
            ))}
          </ul>
        )}
      </div>
      {action && (
        <RimButton size="lg" className="mt-24 w-full rounded-[calc(var(--cui-card-radius)-8px)] text-[12px]" onClick={onAction}>
          {action}
        </RimButton>
      )}
      {note && <p className={cn('px-4 pb-2 text-center text-[12px] text-cui-fg-2', action ? 'pt-3' : 'pt-2')}>{note}</p>}
    </article>
  )
  return featured ? <Featured>{card}</Featured> : card
}

/** Renders its card in the opposite theme of the nearest one around it, following it as it changes. */
function Featured({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<'light' | 'dark'>('light')

  useLayoutEffect(() => {
    const scope = ref.current?.parentElement?.closest<HTMLElement>('[data-cui-mode]') ?? document.documentElement
    const read = () => setMode(scope.dataset.cuiMode === 'dark' ? 'dark' : 'light')
    read()
    const mo = new MutationObserver(read)
    mo.observe(scope, { attributes: true, attributeFilter: ['data-cui-mode'] })
    return () => mo.disconnect()
  }, [])

  return (
    <ThemeScope ref={ref} theme={mode === 'dark' ? 'light' : 'dark'} className="grid rounded-cui-card">
      {children}
    </ThemeScope>
  )
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-cui-fg">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}
