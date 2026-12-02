import { useEffect, useState, type ReactNode } from 'react'
import { useIndicator } from '@/hooks/use-indicator'
import { Badge } from '@/components/badge/badge'
import { RimButton } from '@/components/rim-button/rim-button'
import { playClick } from '@/sounds/click/click'
import { ThemeScope, useTheme } from '@/hooks/use-theme'
import { cn } from '@/lib/cn'
import { Button, Hero, Icon } from './brand'
import { BuddyPerch } from './buddy'
import DitherClouds, { NIGHT_TONES, PAGE_TONES, type CloudTones } from './brand/DitherClouds'
import { Snippet } from './code-viewer'
import { navigate } from './router'
import { componentEntries, defaultOptions, isPro, type ComponentEntry } from './registry'
import { Stage } from './stage'

const NAV = [
  { title: 'Components', items: [{ id: 'components', label: 'All components' }] },
  {
    title: 'Start',
    items: [
      { id: 'start', label: 'Get started' },
    ],
  },
]
const IDS = NAV.flatMap((g) => g.items.map((i) => i.id))

export function UiPage() {
  const [active, setActive] = useState(IDS[0])
  const [onPricing, setOnPricing] = useState(false)

  useEffect(() => {
    const visible = new Map<string, boolean>()
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => visible.set(e.target.id, e.isIntersecting))
        const first = IDS.find((id) => visible.get(id))
        if (first) setActive(first)
      },
      { rootMargin: '-15% 0px -60% 0px' },
    )
    IDS.forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])

  // Pricing spans the full width, so the side nav steps aside once it fills the upper part of the screen.
  useEffect(() => {
    const el = document.getElementById('pricing')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOnPricing(e.isIntersecting), { rootMargin: '0px 0px -40% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <Hero
        title={
          <>
            Components that
            <br /> click into place.
          </>
        }
        lede="Copy-paste React components for Tailwind CSS v4, with springy micro-interactions, small hooks and adaptive themes."
        primary={
          // The library's Rim Button, with the same click as its Components page demo.
          <RimButton
            className="px-4"
            onClick={() => {
              playClick()
              window.location.hash = 'components'
            }}
          >
            Browse components
          </RimButton>
        }
        secondary={{ label: 'Get started', href: '#start' }}
        clouds
      />
      <div className="container wide grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[192px_minmax(0,1fr)]">
        <SideNav active={active} hidden={onPricing} />
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-(--section-space)">
          <Components />
          <GetStarted />
        </div>
      </div>
      <div className="container wide mt-(--section-space)">
        <Pricing perched={onPricing} />
      </div>
    </>
  )
}

/* ───────── Side nav ───────── */

function SideNav({ active, hidden }: { active: string; hidden?: boolean }) {
  const { containerRef, rect, animate } = useIndicator<HTMLDivElement>(active)
  return (
    <nav aria-label="On this page" className="hidden lg:block">
      <div
        ref={containerRef}
        inert={hidden}
        className={cn(
          'sticky top-[calc(var(--nav-height)+16px)] grid max-h-[calc(100svh-var(--nav-height)-32px)] gap-6 overflow-y-auto pb-6',
          'transition-[opacity,translate] duration-300 ease-glide',
          hidden && '-translate-y-2 opacity-0',
        )}
      >
        <span
          aria-hidden="true"
          className={cn('absolute left-0 top-0 rounded-full bg-soft', animate && 'transition-[translate,width,height] duration-450 ease-spring')}
          style={rect ? { width: rect.width, height: rect.height, translate: `${rect.x}px ${rect.y}px` } : { opacity: 0 }}
        />
        {NAV.map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-2 text-[12px] text-muted">{group.title}</p>
            <ul className="grid gap-0.5">
              {group.items.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    data-indicator-key={item.id}
                    aria-current={active === item.id ? 'true' : undefined}
                    className={cn(
                      'relative block rounded-full px-3 py-2 text-[12px] transition-colors duration-200',
                      active === item.id ? 'text-fg' : 'text-fg-2 hover:text-fg',
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  )
}

function SectionTitle({ id, title, lede }: { id: string; title: ReactNode; lede?: ReactNode }) {
  return (
    <>
      <h2 id={id} className="h2">
        {title}
      </h2>
      {lede && <p className="t-small mt-2 max-w-[58ch] text-pretty">{lede}</p>}
    </>
  )
}

/* ───────── Get started ───────── */

const STEPS = [
  { title: 'Add the helpers', body: 'Two tiny packages merge class names. React 19 and Tailwind CSS v4 are assumed.', code: 'npm i clsx tailwind-merge' },
  { title: 'Import the tokens', body: 'Copy src/styles/cloud-ui.css and import it right after Tailwind.', code: '@import "tailwindcss";\n@import "./styles/cloud-ui.css";' },
  { title: 'Copy what you need', body: 'Use the Code view on the docs, or copy a file with everything it imports from a clone of this repo.', code: 'npm run add -- click --to ../app/src' },
]

function GetStarted() {
  return (
    <section id="start" aria-labelledby="start-title">
      <SectionTitle
        id="start-title"
        title="Get started"
        lede={
          <>
            There is no package to install: you copy files and own them. Imports use the <code className="font-mono text-[12px] font-medium text-fg-2">@/</code> alias for{' '}
            <code className="font-mono text-[12px] font-medium text-fg-2">src/</code>.
          </>
        }
      />
      <ol className="mt-8 grid max-w-144 gap-12">
        {STEPS.map((step, i) => (
          <li key={step.title}>
            <h3 className="text-[16px] font-medium">
              <span className="mr-2 tabular-nums text-muted">{i + 1}</span>
              {step.title}
            </h3>
            <p className="mt-1 text-[12px] text-muted text-pretty">{step.body}</p>
            <Snippet code={step.code} className="mt-3 bg-surface font-medium" />
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ───────── Pricing ───────── */

interface Plan {
  id: string
  name: string
  blurb: string
  price: string
  per: string
  badge?: string
  features: string[]
  cta: { label: string; href: string; arrow?: boolean }
  note: string
}

const FREE: Plan = {
  id: 'free',
  name: 'Free',
  blurb: 'Everything you need to start building.',
  price: '$0',
  per: 'forever',
  features: ['Free components and hooks', 'Copy-paste source you own', 'Every theme'],
  cta: { label: 'Get started', href: '#start' },
  note: 'No card needed',
}

const PRO: Plan = {
  id: 'pro',
  name: 'Pro',
  badge: 'Lifetime',
  blurb: 'Every component, now and later.',
  price: '$19.99',
  per: 'USD, one-time',
  features: ['Everything in Free', 'Every Pro component', 'All future Pro components', 'No subscription, no renewals'],
  cta: { label: 'Get Pro', href: '/pro', arrow: true },
  note: 'Pay once, yours for good',
}

function Pricing({ perched }: { perched: boolean }) {
  const { mode } = useTheme()
  // Pro flips to the opposite theme, so it stands out while staying monochrome.
  const proTheme = mode === 'dark' ? 'light' : 'dark'
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="mx-auto grid max-w-224 justify-items-center text-center">
      <SectionTitle id="pricing-title" title="Pricing" lede="Start free. Pay once for Pro and keep it." />
      <ul className="mt-8 grid w-full gap-4 text-left sm:grid-cols-2">
        <li className="grid">
          <PlanCard plan={FREE} className="bg-surface" />
        </li>
        <li className="relative grid">
          <ThemeScope theme={proTheme} className="grid rounded-card">
            <PlanCard plan={PRO} clouds={proTheme === 'dark' ? NIGHT_TONES : PAGE_TONES} />
          </ThemeScope>
          {/* While Pricing is on screen the site's cloud buddy flies up here and sits on the top edge, in the page's own colors (outside the card, so it isn't clipped). */}
          <BuddyPerch active={perched} className="pointer-events-none absolute -top-8 right-8 z-10 pointer-coarse:hidden" />
        </li>
      </ul>
    </section>
  )
}

/**
 * Text sits 24px in (8 + 16); the button sits 8px in, so its corners are the card's minus 8.
 * With `clouds`, a dithered cloud bank rises behind the button; it drifts faster while the card is hovered.
 */
function PlanCard({ plan, clouds, className }: { plan: Plan; clouds?: CloudTones; className?: string }) {
  const featured = Boolean(clouds)
  // Hovering or focusing the featured card speeds its clouds up.
  const [lively, setLively] = useState(false)
  return (
    <article
      aria-labelledby={`plan-${plan.id}`}
      className={cn('relative isolate flex flex-col overflow-hidden rounded-card p-2', className)}
      onPointerEnter={featured ? () => setLively(true) : undefined}
      onPointerLeave={featured ? () => setLively(false) : undefined}
      onFocus={featured ? () => setLively(true) : undefined}
      onBlur={featured ? () => setLively(false) : undefined}
    >
      {clouds && <DitherClouds tones={clouds} speed={2} boost={lively} className="absolute inset-0 -z-10 size-full" />}
      {featured && (
        // A soft glow along the top edge, with a faint highlight line. It takes the card's text color,
        // so it's white on the dark card and dark on the light one.
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-32 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--fg)_22%,transparent),transparent_70%)] before:absolute before:inset-x-8 before:top-0 before:h-px before:bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--fg)_55%,transparent),transparent)]"
        />
      )}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 id={`plan-${plan.id}`} className="t-h3">
            {plan.name}
          </h3>
          {plan.badge && <Badge>{plan.badge}</Badge>}
        </div>
        <p className="mt-1 text-[12px] text-muted">{plan.blurb}</p>
        <p className="mt-6 flex items-baseline gap-2">
          <span className="text-[32px] leading-none font-semibold tracking-[-0.04em]">{plan.price}</span>
          <span className="text-[12px] text-muted">{plan.per}</span>
        </p>
        <ul className="mt-6 grid gap-3 border-t border-line pt-6">
          {plan.features.map((f) => (
            <li key={f} className="flex items-center gap-2 text-[12px] text-fg-2">
              <Icon name="check" size={16} className="shrink-0 text-fg" />
              {f}
            </li>
          ))}
        </ul>
      </div>
      {featured ? (
        // The featured plan uses the library's Rim Button, with the same click as its Components page demo.
        <RimButton
          size="lg"
          className="mt-24 w-full rounded-[calc(var(--card-radius)-8px)] text-[12px]"
          onClick={() => {
            playClick()
            navigate(plan.cta.href)
          }}
        >
          {plan.cta.label}
          {plan.cta.arrow && <Icon name="arrow" size={16} />}
        </RimButton>
      ) : (
        // Not the `block` prop: Tailwind's own `block` utility would win and drop the centering.
        <Button
          href={plan.cta.href}
          variant="quiet"
          icon={plan.cta.arrow ? 'arrow' : undefined}
          className="mt-24 flex w-full rounded-[calc(var(--card-radius)-8px)] bg-fill text-fg shadow-none hover:bg-fill-hover"
        >
          {plan.cta.label}
        </Button>
      )}
      <p className="px-4 pt-3 pb-2 text-center text-[12px] text-fg-2">{plan.note}</p>
    </article>
  )
}

/* ───────── Components ───────── */

function Components() {
  return (
    <section id="components" aria-labelledby="components-title">
      <SectionTitle id="components-title" title="Components" lede="Try each one right here, with its sound. Open one for its options and code." />
      {componentEntries.length > 0 ? (
        <ul className="mt-6 grid gap-x-4 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
          {componentEntries.map((entry) => (
            <li key={entry.id}>
              <ComponentCard entry={entry} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 grid min-h-64 place-items-center rounded-card bg-surface p-8 text-center">
          <div>
            <p className="text-[12px] font-medium">No components yet</p>
            <p className="mt-1 text-[12px] text-muted text-pretty">
              Add a folder in <code className="font-mono text-[12px] font-medium">src/components</code> with the component and its <code className="font-mono text-[12px] font-medium">.docs.tsx</code> entry.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

/**
 * A live preview tile: the component works right on the card, with its sound.
 * The empty space around it and the name below open the component's page.
 */
function ComponentCard({ entry }: { entry: ComponentEntry }) {
  const href = `/components/${entry.id}`
  return (
    // Lifted while something inside has focus, so an opened menu floats over the cards below.
    // At rest the card crops what runs past its edge (e.g. the Color Picker thumb).
    <article aria-labelledby={`card-${entry.id}`} className="group relative focus-within:z-10">
      <div className="relative aspect-16/10 rounded-3xl not-focus-within:overflow-clip bg-surface shadow-[inset_0_0_0_1px_var(--line)] transition-[background-color] duration-300 has-[>a:hover]:bg-surface-hover">
        {/* The card's background is a link too; it sits behind the component, so the component stays usable. */}
        <a href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0 rounded-[inherit]" />
        {/* The same 32px clear on every side of every card; bigger demos shrink to fit inside it. pointer-events
            pass through the empty stage to the link, and come back on the demo itself. */}
        <Stage fitHeight className="pointer-events-none absolute inset-0 p-8 *:pointer-events-auto">
          {entry.Thumb ? <entry.Thumb /> : <entry.Demo options={defaultOptions(entry)} />}
        </Stage>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 px-1">
        <div className="flex min-w-0 items-center gap-2">
          <a id={`card-${entry.id}`} href={href} className="truncate rounded-sm text-[12px] font-medium text-fg transition-colors hover:text-fg-2">
            {entry.name}
          </a>
          {isPro(entry) && <span className="text-[12px] font-semibold">Pro</span>}
        </div>
        <span className="shrink-0 text-[12px] text-muted">{entry.category}</span>
      </div>
    </article>
  )
}
