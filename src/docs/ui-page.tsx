import { useEffect, useState, type ReactNode } from 'react'
import { Badge } from '@/components/badge/badge'
import { RimButton } from '@/components/rim-button/rim-button'
import { SegmentedControl } from '@/components/segmented-control/segmented-control'
import { Slider } from '@/components/slider/slider'
import { SoftIcon, softIcons } from '@/components/soft-icon/soft-icon'
import { Toggle } from '@/components/toggle/toggle'
import { useSound } from '@/hooks/use-sound'
import { playBuzz } from '@/sounds/buzz/buzz'
import { playClick } from '@/sounds/click/click'
import { playDing } from '@/sounds/ding/ding'
import { playHover } from '@/sounds/hover/hover'
import { playLift } from '@/sounds/lift/lift'
import { playPop } from '@/sounds/pop/pop'
import { playSlider } from '@/sounds/slider/slider'
import { playSquish } from '@/sounds/squish/squish'
import { playThock } from '@/sounds/thock/thock'
import { playThud } from '@/sounds/thud/thud'
import { playTwinkle } from '@/sounds/twinkle/twinkle'
import { Snippet } from './code-viewer'
import { ThemeScope, useTheme } from '@/hooks/use-theme'
import { cn } from '@/lib/cn'
import { Hero, Icon } from './brand'
import { BuddyPerch } from './buddy'
import DitherClouds, { NIGHT_TONES, PAGE_TONES, type CloudTones } from './brand/DitherClouds'
import { navigate } from './router'
import { componentEntries, defaultOptions, isPro, type ComponentEntry } from './registry'
import { Stage } from './stage'

export function UiPage() {
  const [onPricing, setOnPricing] = useState(false)

  // Once Pricing fills the upper part of the screen, the cloud buddy perches on the Pro card.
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
        secondary={{ label: 'Get started', href: '/docs/quick-start' }}
        clouds
      />
      <div className="container wide">
        <Features />
      </div>
      <div className="container wide mt-(--section-space)">
        <Components />
      </div>
      <div className="container wide mt-(--section-space)">
        <Pricing perched={onPricing} />
      </div>
    </>
  )
}

function SectionTitle({ id, title, lede }: { id: string; title: ReactNode; lede?: ReactNode }) {
  return (
    <>
      <h2 id={id} className="h2 font-bold">
        {title}
      </h2>
      {lede && <p className="t-small mt-2 max-w-[58ch] text-pretty">{lede}</p>}
    </>
  )
}

/* ───────── Features ───────── */

/** Every sound in the library, in the order the Sounds card plays them. */
const SOUNDS = [
  { name: 'Click', play: () => playClick() },
  { name: 'Pop', play: () => playPop() },
  { name: 'Ding', play: () => playDing() },
  { name: 'Thock', play: () => playThock() },
  { name: 'Squish', play: () => playSquish() },
  { name: 'Lift', play: () => playLift() },
  { name: 'Thud', play: () => playThud() },
  { name: 'Twinkle', play: () => playTwinkle() },
  { name: 'Hover', play: () => playHover() },
  { name: 'Buzz', play: () => playBuzz() },
  { name: 'Slider', play: () => playSlider({ position: 0.5 }) },
] as const

/** A few morphing pairs from the Soft Icons set. */
const ICON_PAIRS = [
  { icon: softIcons.menu, label: 'Menu' },
  { icon: softIcons.play, label: 'Play' },
  { icon: softIcons.theme, label: 'Theme' },
  { icon: softIcons.lock, label: 'Lock' },
  { icon: softIcons.volume, label: 'Volume' },
]

/**
 * What CloudUI is made of, as a bento of cards. Each card's top is a live piece of the library
 * (the components work, with their sounds); the title and a line of text sit below.
 */
function Features() {
  const count = componentEntries.length
  return (
    <section id="features" aria-labelledby="features-title">
      <SectionTitle id="features-title" title="What's inside" lede="Components, icons and sounds made to work together, in your own code." />
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <li className="sm:col-span-2 xl:col-span-3">
          <article aria-labelledby="feature-components" className="rounded-card bg-surface p-6">
            <h3 id="feature-components" className="t-h3 font-bold">
              {count} components
            </h3>
            <p className="t-small mt-1 max-w-[64ch] text-pretty">
              Buttons, inputs, menus, dates, toasts and more. Each one springs when you use it and plays a sound made for it.
            </p>
          </article>
        </li>
        <FeatureCard id="icons" title="Soft icons" text="The whole Lucide set redrawn soft: filled shapes with cut-out details, or plain lines. Pairs morph into each other with a squish.">
          <div className="flex flex-wrap justify-center gap-1">
            {ICON_PAIRS.map(({ icon, label }) => (
              <SoftIcon key={label} icon={icon} aria-label={label} />
            ))}
          </div>
        </FeatureCard>
        <FeatureCard id="spatial" title="Spatial audio" text="Every sound is heard from where it happens. Drag the slider and the ticks travel from your left ear to your right.">
          <Slider label="Pan" defaultValue={50} ticks={24} onTickChange={(lit, ticks) => playSlider({ position: lit / ticks })} />
        </FeatureCard>
        <FeatureCard id="sounds" title={`${SOUNDS.length} synthesized sounds`} text="Modelled on real materials, built in the browser with no audio files. Every play varies a little, the way a real tap would.">
          <SoundCycler />
        </FeatureCard>
        <FeatureCard id="themes" title="Adaptive themes" text="Light, dark, paper and ember, or follow the system. One set of tokens, with an accent color you can swap.">
          <ThemeSwitch />
        </FeatureCard>
        <FeatureCard id="kind" title="Kind to everyone" text="Motion settles for anyone who prefers reduced motion, keyboard focus is always visible, and sound is one switch to mute.">
          <SoundSwitch />
        </FeatureCard>
        <FeatureCard id="code" title="Code you own" text="No package to install. Copy the files, change anything, with small hooks for state, sound, theme and focus.">
          <Snippet code="npm i clsx tailwind-merge" className="w-full max-w-80" />
        </FeatureCard>
      </ul>
    </section>
  )
}

/** A feature: a live demo on top, then its title and a line of text, 24px in. */
function FeatureCard({ id, title, text, children }: { id: string; title: ReactNode; text: ReactNode; children: ReactNode }) {
  return (
    <li className="grid">
      <article aria-labelledby={`feature-${id}`} className="flex flex-col rounded-card bg-surface p-6">
        <div className="grid h-32 place-items-center font-sans font-semibold">{children}</div>
        <h3 id={`feature-${id}`} className="t-h3 mt-6 font-bold">
          {title}
        </h3>
        <p className="t-small mt-1 text-pretty">{text}</p>
      </article>
    </li>
  )
}

/** One button that plays the library's sounds in turn, naming the one it plays next. */
function SoundCycler() {
  const [i, setI] = useState(0)
  const sound = SOUNDS[i]
  return (
    <RimButton
      className="px-4"
      onClick={() => {
        sound.play()
        setI((i + 1) % SOUNDS.length)
      }}
    >
      Play {sound.name}
    </RimButton>
  )
}

/** The site's theme, switched from the card. */
function ThemeSwitch() {
  const { resolved, setTheme, themes } = useTheme()
  return (
    <SegmentedControl
      label="Theme"
      options={themes.map((t) => ({ value: t.id, label: t.label }))}
      value={resolved}
      onValueChange={(id) => {
        playClick()
        setTheme(id)
      }}
    />
  )
}

/** The site-wide sound switch. */
function SoundSwitch() {
  const { enabled, setEnabled } = useSound()
  return (
    <Toggle
      checked={enabled}
      onCheckedChange={(on) => {
        setEnabled(on)
        playClick({ pitch: on ? 2 : -3 })
      }}
    >
      Sound
    </Toggle>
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
  cta?: { label: string; href: string; arrow?: boolean }
  note: string
}

const FREE: Plan = {
  id: 'free',
  name: 'Free',
  blurb: 'Everything you need to start building.',
  price: '$0',
  per: 'forever',
  features: ['Free components and hooks', 'Copy-paste source you own', 'Every theme'],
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
  const { cta } = plan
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
          <h3 id={`plan-${plan.id}`} className="t-h3 font-bold">
            {plan.name}
          </h3>
          {plan.badge && <Badge>{plan.badge}</Badge>}
        </div>
        <p className="mt-1 text-[12px] text-muted">{plan.blurb}</p>
        <p className="mt-6 flex items-baseline gap-2">
          <span className="text-[32px] leading-none font-extrabold tracking-[-0.04em]">{plan.price}</span>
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
      {cta && (
        // The plan's button is the library's Rim Button, with the same click as its Components page demo.
        <RimButton
          size="lg"
          className="mt-24 w-full rounded-[calc(var(--card-radius)-8px)] text-[12px]"
          onClick={() => {
            playClick()
            navigate(cta.href)
          }}
        >
          {cta.label}
          {cta.arrow && <Icon name="arrow" size={16} />}
        </RimButton>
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
            <p className="text-[12px] font-bold">No components yet</p>
            <p className="mt-1 text-[12px] text-muted text-pretty">
              Add a folder in <code className="font-mono text-[12px] font-bold">src/components</code> with the component and its <code className="font-mono text-[12px] font-bold">.docs.tsx</code> entry.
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
          <a id={`card-${entry.id}`} href={href} className="truncate rounded-sm text-[12px] font-bold text-fg transition-colors hover:text-fg-2">
            {entry.name}
          </a>
          {isPro(entry) && <span className="text-[12px] font-extrabold">Pro</span>}
        </div>
        <span className="shrink-0 text-[12px] text-muted">{entry.category}</span>
      </div>
    </article>
  )
}
