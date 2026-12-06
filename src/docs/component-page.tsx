import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { playSquish } from '@/sounds/squish/squish'
import { ThemeScope, useTheme } from '@/hooks/use-theme'
import { SegmentedControl } from '@/components/segmented-control/segmented-control'
import { Input } from '@/components/input/input'
import { Dropdown } from '@/components/dropdown/dropdown'
import { playHover } from '@/sounds/hover/hover'
import { cn } from '@/lib/cn'
import { Button, Segmented } from './chrome'
import { Snippet } from './code-viewer'
import { Close, CopyCheck, Expand, Search } from './icons'
import { componentCategories, componentEntries, defaultOptions, sounds, type ComponentEntry } from './registry'
import type { ComponentExample } from './entries'
import { navigate } from './router'
import { PACKAGE, packageUsage } from './source'
import { Stage } from './stage'

type Stage = 'light' | 'dark'

export function ComponentPage({ id }: { id: string }) {
  const entry = componentEntries.find((c) => c.id === id)
  if (!entry) return <NotFound />
  // The side list lives outside the keyed detail, so it isn't remounted on a switch and keeps its scroll.
  return (
    <div className="container wide grid grid-cols-[minmax(0,1fr)] gap-12 pt-4 md:pt-8 lg:grid-cols-[192px_minmax(0,1fr)] xl:grid-cols-[192px_minmax(0,1fr)_256px]">
      <SideList active={entry.id} />
      <ComponentDetail key={entry.id} entry={entry} />
    </div>
  )
}

function ComponentDetail({ entry }: { entry: ComponentEntry }) {
  const { mode } = useTheme()
  const [options, setOptions] = useState(() => defaultOptions(entry))
  const [stage, setStage] = useState<Stage>(mode)
  const [full, setFull] = useState(false)
  // Every component comes with the npm package, so its usage imports from there.
  const usage = packageUsage(entry.usage(options))

  useEffect(() => {
    document.title = `${entry.name} · CloudUI`
    return () => {
      document.title = 'CloudUI'
    }
  }, [entry.name])

  // Changing an option swaps the demo's look at once, like a theme switch: with transitions on, parts
  // would fade or glide from the old look (a toggle thumb springing to a new size, a button's fill lagging).
  // Gliding pills (data-keep-motion) snap through useIndicator's `look` instead.
  const stageRef = useRef<HTMLDivElement>(null)
  const firstOptions = useRef(true)
  useLayoutEffect(() => {
    const el = stageRef.current
    if (firstOptions.current || !el) {
      firstOptions.current = false
      return
    }
    el.setAttribute('data-cui-theme-instant', '')
    void el.offsetHeight // flush styles with transitions off
    el.removeAttribute('data-cui-theme-instant')
  }, [options])

  const preview = <entry.Demo options={options} />

  return (
    <>
      <div className="min-w-0">
        {/* The side list is hidden below lg: phones and tablets jump between components here, like the docs pages. */}
        <Dropdown
          label="Component"
          value={entry.id}
          onValueChange={(id) => navigate(`/components/${id}`)}
          onHighlightChange={() => playHover()}
          options={componentCategories.flatMap((cat) =>
            componentEntries.filter((c) => c.category === cat).map((c) => ({ value: c.id, label: c.name, section: cat })),
          )}
          className="mb-8 lg:hidden"
        />
        <nav aria-label="Breadcrumb" className="text-[12px] text-cui-muted">
          <a href="/#components" className="transition-colors hover:text-cui-fg">
            Components
          </a>
          <span className="px-2">/</span>
          <span>{entry.category}</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <h1 className="text-[24px] font-bold leading-[1.15] tracking-[-0.02em]">{entry.name}</h1>
          <div className="flex gap-2">
            <CopyAction text={usage} label="Copy usage" variant="soft" />
            <CopyAction text={INSTALL} label="Copy install" variant="dark" />
          </div>
        </div>
        <p className="mt-2 max-w-[60ch] text-[12px] text-cui-muted text-pretty">{entry.description}</p>

        {/* Preview */}
        <ThemeScope ref={stageRef} theme={stage} className="relative mt-6 rounded-cui-card shadow-[inset_0_0_0_1px_var(--cui-line)]">
          {/* 12px in from the stage's corner: controls round at card radius minus 12px. */}
          <div className="absolute right-3 top-3 flex items-center gap-2 [--seg-r:calc(var(--cui-card-radius)-12px)]">
            <Button variant="soft" size="sm" className="h-8 gap-2 rounded-(--seg-r) px-3 text-[12px]" onClick={() => setFull(true)}>
              <Expand width={12} height={12} />
              Full screen
            </Button>
            <Segmented
              label="Preview theme"
              value={stage}
              onChange={setStage}
              choices={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </div>
          {/* 64px top and bottom clears the controls above (12px in + 32px tall + room) and keeps the
              demo centered; 48px at the sides. A demo with an opening menu gets that much more. */}
          <Stage
            className="min-h-84 px-6 sm:px-12"
            style={{ paddingBlock: Math.max(64, (entry.overlay ?? 0) + 32) }}
          >
            {preview}
          </Stage>
        </ThemeScope>

        {/* Options */}
        {entry.options.length > 0 && (
          <section aria-labelledby="options-title" className="mt-12">
            <h2 id="options-title" className="text-[16px] font-bold">
              Options
            </h2>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
              {entry.options.map((o) => (
                // Each option is its own box: the 8px-corner track sits 8px in, so the box rounds at 16px.
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cui-surface py-2 pl-4 pr-2">
                  <span className="text-[12px] text-cui-fg-2">{o.label}</span>
                  {/* Many choices (Chain of Thought's patterns) outgrow a phone: the track scrolls sideways
                      instead of pushing the page wide. Rounded like the 8px track so its clipped ends stay round. */}
                  <div className="max-w-full overflow-x-auto rounded-lg">
                    <SegmentedControl
                      label={o.label}
                      options={o.choices}
                      value={options[o.id]}
                      onValueChange={(v) => setOptions((prev) => ({ ...prev, [o.id]: v }))}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Code */}
        <section aria-labelledby="code-title" className="mt-12">
          <h2 id="code-title" className="text-[16px] font-bold">
            Code
          </h2>
          <p className="mt-1 text-[12px] text-cui-muted">
            Usage for the options above. It comes with {PACKAGE} from npm.
          </p>
          <Snippet code={usage} radius="var(--cui-card-radius)" className="mt-3 bg-cui-surface pl-4" />
        </section>

        {/* Examples: every fixed setup at once, each with its own preview and code. */}
        {entry.examples && entry.examples.length > 0 && (
          <section aria-labelledby="examples-title" className="mt-12">
            <h2 id="examples-title" className="text-[16px] font-bold">
              Examples
            </h2>
            <div className="mt-3 grid gap-12">
              {entry.examples.map((ex) => (
                <Example key={ex.id} example={ex} stage={stage} overlay={ex.overlay ?? entry.overlay} />
              ))}
            </div>
          </section>
        )}
      </div>

      <InfoPanel entry={entry} />

      {full && (
        <FullScreen stage={stage} onStage={setStage} onClose={() => setFull(false)} title={entry.name}>
          {preview}
        </FullScreen>
      )}
    </>
  )
}

/* ───────── Examples ───────── */

function Example({ example, stage, overlay = 0 }: { example: ComponentExample; stage: Stage; overlay?: number }) {
  const code = packageUsage(example.code)
  return (
    <section id={`example-${example.id}`} aria-labelledby={`example-${example.id}-title`} className="scroll-mt-[calc(var(--nav-height)+16px)]">
      <h3 id={`example-${example.id}-title`} className="text-[16px] font-bold">
        {example.title}
      </h3>
      {example.description && <p className="mt-1 text-[12px] text-cui-muted">{example.description}</p>}
      {/* 8px frame: preview and snippet round at card radius minus 8px. */}
      <div className="mt-3 grid gap-2 rounded-cui-card bg-cui-surface p-2">
        <ThemeScope theme={stage} className="rounded-[calc(var(--cui-card-radius)-8px)] bg-cui-canvas">
          <Stage className="min-h-64 px-6 sm:px-12" style={{ paddingBlock: Math.max(48, overlay + 32) }}>
            <example.Demo />
          </Stage>
        </ThemeScope>
        <Snippet code={code} radius="calc(var(--cui-card-radius) - 8px)" className="bg-cui-raised pl-4" />
      </div>
    </section>
  )
}

/* ───────── Left list ───────── */

function SideList({ active }: { active: string }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  // A match on the category keeps its whole group; otherwise only the names that match.
  const groups = componentCategories
    .map((cat) => ({
      cat,
      items: componentEntries.filter((c) => c.category === cat && (!q || cat.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))),
    }))
    .filter((g) => g.items.length)
  return (
    <nav aria-label="Components" className="hidden lg:block">
      {/* The header sits outside the scroller, so the field's focus halo isn't clipped and search stays in view. */}
      <div className="sticky top-[calc(var(--nav-height)+16px)] grid max-h-[calc(100svh-var(--nav-height)-32px)] grid-rows-[auto_minmax(0,1fr)] gap-6">
        <div className="grid gap-2">
          <a
            href="/#components"
            className="grid h-8 place-items-center rounded-xl bg-cui-soft text-[12px] font-bold text-cui-fg transition-colors duration-200 hover:bg-cui-soft-hover"
          >
            All components
          </a>
          <label className="relative block">
            <span className="sr-only">Search components</span>
            <Search size={12} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cui-muted" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && query) {
                  e.preventDefault()
                  setQuery('')
                }
                // Enter opens the first match.
                if (e.key === 'Enter' && q && groups[0]) navigate(`/components/${groups[0].items[0].id}`)
              }}
              placeholder="Search"
              className="w-full rounded-xl pl-8"
            />
          </label>
        </div>
        <div className="scroll-fade grid content-start gap-6 overflow-y-auto pb-6">
        {groups.length === 0 && <p className="px-3 text-[12px] text-cui-muted">No components match.</p>}
        {groups.map((g) => (
          <div key={g.cat}>
            <p className="px-3 pb-2 text-[12px] text-cui-muted">{g.cat}</p>
            <ul className="grid gap-0.5">
              {g.items.map((c) => (
                <li key={c.id}>
                  <a
                    href={`/components/${c.id}`}
                    aria-current={c.id === active ? 'page' : undefined}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[12px] transition-colors duration-200',
                      c.id === active ? 'bg-cui-primary font-bold text-cui-on-primary' : 'text-cui-fg-2 hover:bg-cui-soft hover:text-cui-fg',
                    )}
                  >
                    {c.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        </div>
      </div>
    </nav>
  )
}

/* ───────── Right panel ───────── */

function InfoPanel({ entry }: { entry: ComponentEntry }) {
  const soundNames = [entry.sound ?? []].flat().flatMap((id) => sounds.find((s) => s.id === id)?.name ?? [])
  const rows: { label: string; value: ReactNode }[] = [
    { label: 'Category', value: entry.category },
    { label: 'Made for', value: 'React and Tailwind v4' },
    {
      label: soundNames.length > 1 ? 'Sounds' : 'Sound',
      value: soundNames.length ? soundNames.join(', ') : 'None',
    },
    { label: 'Package', value: PACKAGE },
  ]
  return (
    <aside className="grid content-start gap-4 lg:col-start-2 xl:col-start-auto">
      <div className="xl:sticky xl:top-[calc(var(--nav-height)+16px)] grid gap-3">
        <dl className="divide-y divide-cui-line rounded-cui-card bg-cui-surface px-4 py-1">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-4 py-2 text-[12px]">
              <dt className="text-cui-muted">{r.label}</dt>
              <dd className="text-right font-bold text-cui-fg-2">{r.value}</dd>
            </div>
          ))}
        </dl>
        {/* 8px frame so the snippet can round at card radius minus 8px; the text gets the other 12px. */}
        <div className="rounded-cui-card bg-cui-surface p-2">
          <div className="px-3 pt-2">
            <p className="text-[12px] font-bold">Add it to your app</p>
            <p className="mt-0.5 text-[12px] text-cui-muted text-pretty">
              Install once, then import <span className="font-bold text-cui-fg-2">cloudui-react/styles</span> in your CSS.{' '}
              <a href="/docs/quick-start" className="font-bold text-cui-fg-2 transition-colors duration-200 hover:text-cui-fg">
                Setup
              </a>
            </p>
          </div>
          <Snippet code={INSTALL} radius="calc(var(--cui-card-radius) - 8px)" stacked className="mt-2 bg-cui-raised" />
        </div>
      </div>
    </aside>
  )
}

const INSTALL = `npm i ${PACKAGE}`

/* ───────── Full screen ───────── */

function FullScreen({
  stage,
  onStage,
  onClose,
  title,
  children,
}: {
  stage: Stage
  onStage: (s: Stage) => void
  onClose: () => void
  title: string
  children: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  // Portaled: the page's fade-in transform would otherwise trap a fixed overlay inside <main>.
  return createPortal(
    <ThemeScope theme={stage} role="dialog" aria-modal="true" aria-label={`${title} preview`} className="fixed inset-0 z-100 grid animate-cui-fade-up place-items-center font-normal">
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4">
        <p className="text-[12px] font-bold text-cui-fg-2">{title}</p>
        <div className="flex items-center gap-2">
          <Segmented
            label="Preview theme"
            value={stage}
            onChange={onStage}
            choices={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          <Button variant="soft" size="icon" className="size-8 rounded-xl" aria-label="Close full screen" data-tooltip="Close (Esc)" autoFocus onClick={onClose}>
            <Close width={12} height={12} />
          </Button>
        </div>
      </div>
      {children}
    </ThemeScope>,
    document.body,
  )
}

/* ───────── Bits ───────── */

function CopyAction({ text, label, variant }: { text: string; label: string; variant: 'soft' | 'dark' }) {
  const { copied, copy } = useCopyToClipboard()
  return (
    <Button
      size="sm"
      variant={variant}
      className="h-8 rounded-xl px-3"
      onClick={async (e) => {
        // The copy icon morphs into a check once copied, so it squishes like a Cloud Icon.
        const button = e.currentTarget
        const wasCopied = copied
        if ((await copy(text)) && !wasCopied) playSquish(undefined, button)
      }}
      leading={
        <CopyCheck copied={copied} />
      }
    >
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </Button>
  )
}

function NotFound() {
  return (
    <div className="container wide pt-4 md:pt-8">
      <div className="grid min-h-80 place-items-center rounded-cui-card bg-cui-surface p-8 text-center">
        <div>
          <h1 className="text-[16px] font-bold">No component here</h1>
          <p className="mt-1 text-[12px] text-cui-muted">
            It may have been renamed.{' '}
            <a href="/#components" className="text-cui-fg">
              See all components
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
