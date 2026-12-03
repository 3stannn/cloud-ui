import { useState, type ReactNode } from 'react'
import { RimButton } from '@/components/rim-button/rim-button'
import { SegmentedControl } from '@/components/segmented-control/segmented-control'
import { Slider } from '@/components/slider/slider'
import { CloudIcon, cloudIcons } from '@/components/cloud-icon/cloud-icon'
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
import { useTheme } from '@/hooks/use-theme'
import { Hero } from './brand'
import { componentEntries, defaultOptions, type ComponentEntry } from './registry'
import { Stage } from './stage'

export function UiPage() {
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

/** A few morphing pairs from the Cloud Icons set. */
const ICON_PAIRS = [
  { icon: cloudIcons.menu, label: 'Menu' },
  { icon: cloudIcons.play, label: 'Play' },
  { icon: cloudIcons.theme, label: 'Theme' },
  { icon: cloudIcons.lock, label: 'Lock' },
  { icon: cloudIcons.volume, label: 'Volume' },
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
          <article aria-labelledby="feature-components" className="rounded-cui-card bg-cui-surface p-6">
            <h3 id="feature-components" className="t-h3 font-bold">
              {count} components
            </h3>
            <p className="t-small mt-1 max-w-[64ch] text-pretty">
              Buttons, inputs, menus, dates, toasts and more. Each one springs when you use it and plays a sound made for it.
            </p>
          </article>
        </li>
        <FeatureCard id="icons" title="Cloud icons" text="The whole Lucide set redrawn soft: filled shapes with cut-out details, or plain lines. Pairs morph into each other with a squish.">
          <div className="flex flex-wrap justify-center gap-1">
            {ICON_PAIRS.map(({ icon, label }) => (
              <CloudIcon key={label} icon={icon} aria-label={label} />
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
        <FeatureCard id="code" title="Open source" text="MIT licensed, every component. Install from npm or copy the files and change anything, with small hooks for state, sound, theme and focus.">
          <Snippet code="npm i cloudui-react" className="w-full max-w-80" />
        </FeatureCard>
      </ul>
    </section>
  )
}

/** A feature: a live demo on top, then its title and a line of text, 24px in. */
function FeatureCard({ id, title, text, children }: { id: string; title: ReactNode; text: ReactNode; children: ReactNode }) {
  return (
    <li className="grid">
      <article aria-labelledby={`feature-${id}`} className="flex flex-col rounded-cui-card bg-cui-surface p-6">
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
        <div className="mt-6 grid min-h-64 place-items-center rounded-cui-card bg-cui-surface p-8 text-center">
          <div>
            <p className="text-[12px] font-bold">No components yet</p>
            <p className="mt-1 text-[12px] text-cui-muted text-pretty">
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
      <div className="relative aspect-16/10 rounded-3xl not-focus-within:overflow-clip bg-cui-surface shadow-[inset_0_0_0_1px_var(--cui-line)] transition-[background-color] duration-300 has-[>a:hover]:bg-cui-surface-hover">
        {/* The card's background is a link too; it sits behind the component, so the component stays usable. */}
        <a href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0 rounded-[inherit]" />
        {/* The same 32px clear on every side of every card; bigger demos shrink to fit inside it. pointer-events
            pass through the empty stage to the link, and come back on the demo itself. */}
        <Stage fitHeight className="pointer-events-none absolute inset-0 p-8 *:pointer-events-auto">
          {entry.Thumb ? <entry.Thumb /> : <entry.Demo options={defaultOptions(entry)} />}
        </Stage>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 px-1">
        <a id={`card-${entry.id}`} href={href} className="min-w-0 truncate rounded-sm text-[12px] font-bold text-cui-fg transition-colors hover:text-cui-fg-2">
          {entry.name}
        </a>
        <span className="shrink-0 text-[12px] text-cui-muted">{entry.category}</span>
      </div>
    </article>
  )
}
