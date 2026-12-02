// The Icons page: every Lucide icon as a Soft Icon, then the hand-made set.
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Input } from '@/components/input/input'
import { SegmentedControl } from '@/components/segmented-control/segmented-control'
import { glyph, SoftGlyph, SoftIcon, softIcons, type SoftIconShape, type SoftIconVariant } from '@/components/soft-icon/soft-icon'
import { cn } from '@/lib/cn'
import { playSquish } from '@/sounds/squish/squish'
import { Snippet } from './code-viewer'
import { IconDrawer, type IconState, type OpenIcon } from './icon-drawer'
import { findPartners, label, lucideIcons, softPaths, toPaths, type LucideIcon } from './lucide'

type Slot = 'from' | 'to'

const SET: { key: keyof typeof softIcons; from: string; to: string }[] = [
  { key: 'menu', from: 'Menu', to: 'Close' },
  { key: 'play', from: 'Play', to: 'Pause' },
  { key: 'theme', from: 'Sun', to: 'Moon' },
  { key: 'spark', from: 'Bolt', to: 'Flame' },
  { key: 'lock', from: 'Lock', to: 'Unlock' },
  { key: 'expand', from: 'Expand', to: 'Collapse' },
  { key: 'music', from: 'Music', to: 'Headphones' },
  { key: 'add', from: 'Add', to: 'Added' },
  { key: 'volume', from: 'Volume', to: 'Mute' },
]

/** One icon on its own square: 80px, rounded 16px, on the surface gray. */
const TILE = 'size-20 rounded-2xl bg-surface text-fg hover:bg-surface-hover [&>svg]:size-6'

/** Square tiles that share a row evenly: at least 80px, stretched so the row reaches the edge. */
const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-2'

/**
 * Caps a grid's scroll area at five rows of tiles. Tiles are square and stretch with the width,
 * so a row's height is measured from a tile whenever the area resizes. Until then, 5 × 88px.
 */
function useFiveRows() {
  const ref = useRef<HTMLDivElement>(null)
  const [maxHeight, setMaxHeight] = useState<number>()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      const tile = el.querySelector('li')
      // A row is one tile plus the 8px gap below it.
      if (tile) setMaxHeight(5 * (tile.getBoundingClientRect().height + 8))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { ref, style: maxHeight ? { maxHeight } : undefined }
}

type IconSize = '16' | '24'
const ICON_SIZE: Record<IconSize, string> = { '16': '[&>svg]:size-4', '24': '[&>svg]:size-6' }

const byName = new Map(lucideIcons.map((i) => [i.name, i]))
const partners = findPartners(lucideIcons.map((i) => i.name))

const stateOf = (icon: LucideIcon): IconState => ({ name: label(icon.name), paths: { soft: softPaths(icon), line: toPaths(icon.node) } })

/** A Lucide icon for the drawer, with the icon it turns into, if it has one. */
function openLucide(entry: LucideIcon): OpenIcon {
  const partner = byName.get(partners.get(entry.name) ?? '')
  return { from: stateOf(entry), to: partner && stateOf(partner), match: 'nearest', source: 'lucide' }
}

/** A hand-made Soft Icon for the drawer: the same paths in either look. */
function openSet({ key, from, to }: (typeof SET)[number]): OpenIcon {
  const shape = softIcons[key]
  return {
    from: { name: from, paths: { soft: shape.from, line: shape.from } },
    to: { name: to, paths: { soft: shape.to, line: shape.to } },
    source: 'set',
  }
}

/** An icon on its tile. Pressing it opens the drawer, with a squish. */
function TileButton({ name, icon, variant, onOpen, className }: { name: string; icon: SoftIconShape; variant: SoftIconVariant; onOpen: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-haspopup="dialog"
      data-tooltip={name}
      onClick={(e) => {
        playSquish(undefined, e.currentTarget)
        onOpen()
      }}
      className={cn(
        'inline-flex shrink-0 cursor-pointer select-none items-center justify-center transition-[background-color,scale] duration-300 ease-spring active:scale-90 active:duration-100',
        TILE,
        className,
      )}
    >
      <SoftGlyph icon={icon} variant={variant} />
    </button>
  )
}

export default function IconsPage() {
  const [variant, setVariant] = useState<SoftIconVariant>('soft')
  const [opened, setOpened] = useState<OpenIcon | null>(null)

  useEffect(() => {
    document.title = 'Icons · CloudUI'
    return () => {
      document.title = 'CloudUI'
    }
  }, [])

  return (
    <div className="container wide pt-4 md:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div>
          <h1 className="text-[24px] font-medium leading-[1.15] tracking-[-0.02em]">Icons</h1>
          <p className="mt-2 max-w-[60ch] text-[12px] text-muted text-pretty">
            Familiar controls with a softer touch. Press any icon to watch it morph into its other state on a spring, and copy it as SVG or a React component.
          </p>
        </div>
        <SegmentedControl
          label="Icon style"
          options={[
            { value: 'soft', label: 'Soft' },
            { value: 'line', label: 'Line' },
          ]}
          value={variant}
          onValueChange={setVariant}
        />
      </div>

      <AllIcons variant={variant} onOpen={setOpened} />

      <section aria-labelledby="set-title" className="mt-(--section-space)">
        <h2 id="set-title" className="text-[16px] font-medium">
          Soft Icons
        </h2>
        <p className="mt-1 text-[12px] text-muted">Drawn to go together, so each part has a partner. Press one to watch it morph and copy it.</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {SET.map((item) => (
            <li key={item.key}>
              <TileButton name={item.from} icon={glyph(...softIcons[item.key].from)} variant={variant} onOpen={() => setOpened(openSet(item))} />
            </li>
          ))}
        </ul>
      </section>

      <Maker variant={variant} />

      <IconDrawer icon={opened} onClose={() => setOpened(null)} variant={variant} onVariantChange={setVariant} />
    </div>
  )
}

/* ───────── All icons ───────── */

function AllIcons({ variant, onOpen }: { variant: SoftIconVariant; onOpen: (icon: OpenIcon) => void }) {
  const [query, setQuery] = useState('')
  const [size, setSize] = useState<IconSize>('24')
  const rows = useFiveRows()
  const search = useDeferredValue(query.trim().toLowerCase().replace(/\s+/g, '-'))
  const shown = useMemo(() => (search ? lucideIcons.filter((i) => i.name.includes(search)) : lucideIcons), [search])

  return (
    <section aria-labelledby="all-title" className="mt-12">
      <h2 id="all-title" className="text-[16px] font-medium">
        All icons
      </h2>
      <p className="mt-1 max-w-[60ch] text-[12px] text-muted text-pretty">
        Every Lucide icon, made soft: shapes fill in, and whatever sits inside them is cut out. Press one to open it: watch it turn into its other state, like bell to bell off, and copy it as SVG or React.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <SegmentedControl
          label="Icon size"
          options={[
            { value: '16', label: '16px' },
            { value: '24', label: '24px' },
          ]}
          value={size}
          onValueChange={setSize}
        />
        <SearchBar query={query} onQueryChange={setQuery} count={shown.length} label="Search icons" />
      </div>

      <div {...rows} className="mt-4 max-h-[calc(5*88px)] overflow-y-auto">
        {shown.length ? (
          <ul className={GRID}>
            {shown.map((entry) => (
              <IconTile key={entry.name} entry={entry} variant={variant} size={size} onOpen={onOpen} />
            ))}
          </ul>
        ) : (
          <p className="grid h-24 place-items-center rounded-2xl bg-surface text-[12px] text-muted">No icons match “{query}”</p>
        )}
      </div>
    </section>
  )
}

const clearIcon = glyph('M18 6 6 18', 'M6 6l12 12')

/** The icon count and search, pushed to the right end of a toolbar row. */
function SearchBar({ query, onQueryChange, count, label }: { query: string; onQueryChange: (q: string) => void; count: number; label: string }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="flex w-full items-center gap-3 sm:ml-auto sm:w-auto">
      <span className="shrink-0 text-[12px] text-muted">
        {count.toLocaleString()} {count === 1 ? 'icon' : 'icons'}
      </span>
      <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
        <Input ref={input} type="search" placeholder="Search icons" aria-label={label} value={query} onChange={(e) => onQueryChange(e.target.value)} className="w-full pr-8" />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            data-tooltip="Clear search"
            onClick={(e) => {
              playSquish({ bend: -3, pitch: -2 }, e.currentTarget)
              onQueryChange('')
              input.current?.focus()
            }}
            className="absolute right-1 top-1 inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted transition-[background-color,color,scale] duration-300 ease-spring hover:bg-fill hover:text-fg active:scale-90 active:duration-100"
          >
            <SoftGlyph icon={clearIcon} size={12} />
          </button>
        )}
      </div>
    </div>
  )
}

/* ───────── One tile ───────── */

// One observer for every tile: a tile becomes a live Soft Icon the first time it scrolls into view,
// so the page doesn't measure two thousand icons up front.
const onVisible = new WeakMap<Element, () => void>()
let observer: IntersectionObserver | null = null

function whenVisible(el: Element, run: () => void) {
  observer ??= new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        onVisible.get(e.target)?.()
        observer?.unobserve(e.target)
      }),
    { rootMargin: '160px' },
  )
  onVisible.set(el, run)
  observer.observe(el)
  return () => observer?.unobserve(el)
}

type TileProps = { entry: LucideIcon; variant: SoftIconVariant; size: IconSize; onOpen: (icon: OpenIcon) => void }

function IconTile(props: TileProps) {
  const ref = useRef<HTMLLIElement>(null)
  const [live, setLive] = useState(false)

  useEffect(() => (live || !ref.current ? undefined : whenVisible(ref.current, () => setLive(true))), [live])

  return (
    <li ref={ref} className="aspect-square">
      {live ? <LiveTile {...props} /> : <div className="size-full rounded-2xl bg-surface" />}
    </li>
  )
}

/** Soft paths fill the gaps Lucide leaves around badges and slashes; line keeps Lucide's own. */
const pathsFor = (icon: LucideIcon, variant: SoftIconVariant) => (variant === 'soft' ? softPaths(icon) : toPaths(icon.node))

/** A tile opens the drawer, where the icon morphs into its partner and its code is ready to copy. */
function LiveTile({ entry, variant, size, onOpen }: TileProps) {
  const icon = useMemo(() => glyph(...pathsFor(entry, variant)), [entry, variant])
  return <TileButton name={label(entry.name)} icon={icon} variant={variant} onOpen={() => onOpen(openLucide(entry))} className={cn('size-full', ICON_SIZE[size])} />
}

/* ───────── Make your own ───────── */

/** 'alarm-clock' → 'alarmClock'; a leading digit gets a letter so it stays a valid name. */
const camel = (name: string) => name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()).replace(/^\d/, (d) => `i${d}`)

function Maker({ variant }: { variant: SoftIconVariant }) {
  const [names, setNames] = useState<Record<Slot, string>>({ from: 'bell', to: 'bell-off' })
  const [slot, setSlot] = useState<Slot>('from')
  const [pressed, setPressed] = useState(false)
  const [query, setQuery] = useState('')
  const rows = useFiveRows()
  const search = useDeferredValue(query.trim().toLowerCase().replace(/\s+/g, '-'))
  const shown = useMemo(() => (search ? lucideIcons.filter((i) => i.name.includes(search)) : lucideIcons), [search])

  const from = byName.get(names.from)!
  const to = byName.get(names.to)!
  const shape = useMemo<SoftIconShape>(() => ({ from: pathsFor(from, variant), to: pathsFor(to, variant), match: 'nearest' }), [from, to, variant])

  function pick(name: string) {
    setNames((prev) => ({ ...prev, [slot]: name }))
    // Show the new pair from its start, then, once the end is picked, play the morph.
    setPressed(false)
    if (slot === 'to') requestAnimationFrame(() => setPressed(true))
    else setSlot('to')
  }

  const id = `${camel(names.from)}To${camel(names.to).replace(/^\w/, (c) => c.toUpperCase())}`
  const list = (paths: string[]) => `[\n${paths.map((p) => `    '${p}',`).join('\n')}\n  ]`
  const code = `import { SoftIcon, type SoftIconShape } from '@/components/soft-icon/soft-icon'

// ${label(names.from)} to ${label(names.to).toLowerCase()}, from Lucide (lucide.dev, ISC license)
const ${id}: SoftIconShape = {
  from: ${list(shape.from)},
  to: ${list(shape.to)},
  match: 'nearest',
}

<SoftIcon
  icon={${id}}${variant === 'line' ? '\n  variant="line"' : ''}
  aria-label="${label(names.from)}"
/>`

  return (
    <section aria-labelledby="maker-title" className="mt-(--section-space)">
      <h2 id="maker-title" className="text-[16px] font-medium">
        Make your own
      </h2>
      <p className="mt-1 max-w-[60ch] text-[12px] text-muted text-pretty">
        Pick any icon to start from and any icon to end on. Each part finds the nearest part of a similar size; the rest shrink away or grow in. Copy the code and it works with nothing else to install.
      </p>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="relative grid min-h-84 place-items-center rounded-card shadow-[inset_0_0_0_1px_var(--line)]">
          <SoftIcon
            icon={shape}
            variant={variant}
            pressed={pressed}
            onPressedChange={setPressed}
            aria-label={label(names.from)}
            className="size-24 [&>svg]:size-16"
          />
          <p className="absolute inset-x-0 bottom-4 text-center text-[12px] text-muted">
            <span className="font-medium text-fg">{label(names.from)}</span> to <span className="font-medium text-fg">{label(names.to)}</span>. Press it to morph.
          </p>
        </div>
        <Snippet code={code} radius="var(--card-radius)" className="max-h-84 overflow-y-auto bg-surface pl-4" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <SegmentedControl
          label="Pick for"
          options={[
            { value: 'from', label: <span className="truncate" data-tooltip={label(names.from)}>Start: {label(names.from)}</span> },
            { value: 'to', label: <span className="truncate" data-tooltip={label(names.to)}>End: {label(names.to)}</span> },
          ]}
          value={slot}
          onValueChange={setSlot}
          className="w-full sm:w-120"
        />
        <SearchBar query={query} onQueryChange={setQuery} count={shown.length} label="Search icons to pick" />
      </div>

      {/* Each icon is drawn the first time it scrolls into view, like the tiles in All icons. */}
      <div {...rows} className="mt-4 max-h-[calc(5*88px)] overflow-y-auto">
        {shown.length ? (
          <ul className={GRID}>
            {shown.map((entry) => {
              const { name } = entry
              const current = names[slot] === name
              const other = names[slot === 'from' ? 'to' : 'from'] === name
              return (
                <li key={name}>
                  <button
                    type="button"
                    data-tooltip={label(name)}
                    aria-label={label(name)}
                    aria-pressed={current}
                    onClick={() => pick(name)}
                    className={cn(
                      'grid aspect-square w-full cursor-pointer place-items-center rounded-2xl transition-[background-color,color,scale] duration-300 ease-spring active:scale-95 active:duration-100',
                      current
                        ? 'bg-primary text-on-primary'
                        : other
                          ? 'bg-surface text-fg shadow-[inset_0_0_0_1px_var(--line-strong)]'
                          : 'bg-surface text-fg hover:bg-surface-hover',
                    )}
                  >
                    <PickGlyph entry={entry} variant={variant} />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="grid h-24 place-items-center rounded-2xl bg-surface text-[12px] text-muted">No icons match “{query}”</p>
        )}
      </div>
    </section>
  )
}

/** A picker icon in our own look, drawn once it scrolls into view. */
function PickGlyph({ entry, variant }: { entry: LucideIcon; variant: SoftIconVariant }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [live, setLive] = useState(false)
  useEffect(() => (live || !ref.current ? undefined : whenVisible(ref.current, () => setLive(true))), [live])
  const shape = useMemo(() => (live ? glyph(...pathsFor(entry, variant)) : null), [live, entry, variant])
  return <span ref={ref} className="grid size-6 place-items-center">{shape && <SoftGlyph icon={shape} variant={variant} size={24} />}</span>
}
