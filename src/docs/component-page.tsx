import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { playSquish } from '@/sounds/squish/squish'
import { ThemeScope, useTheme } from '@/hooks/use-theme'
import { SegmentedControl } from '@/components/segmented-control/segmented-control'
import { cn } from '@/lib/cn'
import { Button, Segmented, Tooltip } from './chrome'
import { CodeViewer, Snippet } from './code-viewer'
import { Close, CopyCheck, Expand } from './icons'
import { componentCategories, componentEntries, defaultOptions, isPro, sounds, type ComponentEntry } from './registry'
import { npmDeps, sources, withDeps } from './source'
import { Stage } from './stage'

type Stage = 'light' | 'dark'

export function ComponentPage({ id }: { id: string }) {
  const entry = componentEntries.find((c) => c.id === id)
  if (!entry) return <NotFound />
  return <ComponentDetail key={entry.id} entry={entry} />
}

function ComponentDetail({ entry }: { entry: ComponentEntry }) {
  const { mode } = useTheme()
  const [options, setOptions] = useState(() => defaultOptions(entry))
  const [stage, setStage] = useState<Stage>(mode)
  const [full, setFull] = useState(false)
  const files = useMemo(() => withDeps(entry.file), [entry.file])
  const usage = entry.usage(options)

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
    el.setAttribute('data-theme-instant', '')
    void el.offsetHeight // flush styles with transitions off
    el.removeAttribute('data-theme-instant')
  }, [options])

  const preview = <entry.Demo options={options} />

  return (
    <div className="container wide grid grid-cols-[minmax(0,1fr)] gap-12 pt-4 md:pt-8 lg:grid-cols-[192px_minmax(0,1fr)] xl:grid-cols-[192px_minmax(0,1fr)_256px]">
      <SideList active={entry.id} />

      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
          <a href="/#components" className="transition-colors hover:text-fg">
            Components
          </a>
          <span className="px-2">/</span>
          <span>{entry.category}</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex items-center gap-2">
            <h1 className="text-[24px] font-medium leading-[1.15] tracking-[-0.02em]">{entry.name}</h1>
            {isPro(entry) && <span className="text-[12px] font-semibold">Pro</span>}
          </div>
          <div className="flex gap-2">
            <CopyAction text={usage} label="Copy usage" variant="soft" />
            <CopyAction text={sources[entry.file] ?? ''} label="Copy code" variant="dark" />
          </div>
        </div>
        <p className="mt-2 max-w-[60ch] text-[12px] text-muted text-pretty">{entry.description}</p>

        {/* Preview */}
        <ThemeScope ref={stageRef} theme={stage} className="relative mt-6 rounded-card shadow-[inset_0_0_0_1px_var(--line)]">
          {/* 12px in from the stage's corner: controls round at card radius minus 12px. */}
          <div className="absolute right-3 top-3 flex items-center gap-2 [--seg-r:calc(var(--card-radius)-12px)]">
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
            <h2 id="options-title" className="text-[16px] font-medium">
              Options
            </h2>
            <div className="mt-3 grid gap-2">
              {entry.options.map((o) => (
                // Each option is its own box: the 8px-corner track sits 8px in, so the box rounds at 16px.
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface py-2 pl-4 pr-2">
                  <span className="text-[12px] text-fg-2">{o.label}</span>
                  <SegmentedControl
                    label={o.label}
                    options={o.choices}
                    value={options[o.id]}
                    onValueChange={(v) => setOptions((prev) => ({ ...prev, [o.id]: v }))}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Code */}
        <section aria-labelledby="code-title" className="mt-12">
          <h2 id="code-title" className="text-[16px] font-medium">
            Code
          </h2>
          <p className="mt-1 text-[12px] text-muted">Usage for the options above, then the file to copy into your project.</p>
          <Snippet code={usage} radius="var(--card-radius)" className="mt-3 bg-surface pl-4" />
          <div className="mt-3">
            <CodeViewer files={files} />
          </div>
        </section>
      </div>

      <InfoPanel entry={entry} files={files} />

      {full && (
        <FullScreen stage={stage} onStage={setStage} onClose={() => setFull(false)} title={entry.name}>
          {preview}
        </FullScreen>
      )}
    </div>
  )
}

/* ───────── Left list ───────── */

function SideList({ active }: { active: string }) {
  const groups = componentCategories.map((cat) => ({ cat, items: componentEntries.filter((c) => c.category === cat) })).filter((g) => g.items.length)
  return (
    <nav aria-label="Components" className="hidden lg:block">
      <div className="sticky top-[calc(var(--nav-height)+16px)] grid max-h-[calc(100svh-var(--nav-height)-32px)] gap-6 overflow-y-auto pb-6">
        <a
          href="/#components"
          className="grid h-8 place-items-center rounded-xl bg-soft text-[12px] font-medium text-fg transition-colors duration-200 hover:bg-soft-hover"
        >
          All components
        </a>
        {groups.map((g) => (
          <div key={g.cat}>
            <p className="px-3 pb-2 text-[12px] text-muted">{g.cat}</p>
            <ul className="grid gap-0.5">
              {g.items.map((c) => (
                <li key={c.id}>
                  <a
                    href={`/components/${c.id}`}
                    aria-current={c.id === active ? 'page' : undefined}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[12px] transition-colors duration-200',
                      c.id === active ? 'bg-primary font-medium text-on-primary' : 'text-fg-2 hover:bg-soft hover:text-fg',
                    )}
                  >
                    {c.name}
                    {isPro(c) && <span className="text-[12px] font-semibold">Pro</span>}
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

/* ───────── Right panel ───────── */

function InfoPanel({ entry, files }: { entry: ComponentEntry; files: string[] }) {
  const packages = npmDeps(files)
  const soundNames = [entry.sound ?? []].flat().flatMap((id) => sounds.find((s) => s.id === id)?.name ?? [])
  const rows: { label: string; value: ReactNode }[] = [
    { label: 'Category', value: entry.category },
    { label: 'Made for', value: 'React and Tailwind v4' },
    {
      label: soundNames.length > 1 ? 'Sounds' : 'Sound',
      value: soundNames.length ? soundNames.join(', ') : 'None',
    },
    { label: 'Files', value: files.length },
    { label: 'Needs', value: packages.length ? packages.join(', ') : 'Nothing else' },
  ]
  return (
    <aside className="grid content-start gap-4 lg:col-start-2 xl:col-start-auto">
      <div className="xl:sticky xl:top-[calc(var(--nav-height)+16px)] grid gap-3">
        <dl className="divide-y divide-line rounded-card bg-surface px-4 py-1">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-4 py-2 text-[12px]">
              <dt className="text-muted">{r.label}</dt>
              <dd className="text-right font-medium text-fg-2">{r.value}</dd>
            </div>
          ))}
        </dl>
        {/* 8px frame so the snippet can round at card radius minus 8px; the text gets the other 12px. */}
        <div className="rounded-card bg-surface p-2">
          <div className="px-3 pt-2">
            <p className="text-[12px] font-medium">Add it to your app</p>
            <p className="mt-0.5 text-[12px] text-muted text-pretty">From a clone of this repo. It copies the file and everything it imports.</p>
          </div>
          <Snippet
            code={`npm run add -- ${entry.file.split('/').pop()?.replace(/\.tsx?$/, '')} --to ../app/src`}
            radius="calc(var(--card-radius) - 8px)"
            stacked
            className="mt-2 bg-raised"
          />
        </div>
      </div>
    </aside>
  )
}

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
    <ThemeScope theme={stage} role="dialog" aria-modal="true" aria-label={`${title} preview`} className="fixed inset-0 z-100 grid animate-fade-up place-items-center">
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4">
        <p className="text-[12px] font-medium text-fg-2">{title}</p>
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
          <Tooltip content="Close (Esc)" side="bottom" align="end">
            <Button variant="soft" size="icon" className="size-8 rounded-xl" aria-label="Close full screen" autoFocus onClick={onClose}>
              <Close width={12} height={12} />
            </Button>
          </Tooltip>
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
        // The copy icon morphs into a check once copied, so it squishes like a Soft Icon.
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
      <div className="grid min-h-80 place-items-center rounded-card bg-surface p-8 text-center">
        <div>
          <h1 className="text-[16px] font-medium">No component here</h1>
          <p className="mt-1 text-[12px] text-muted">
            It may have been renamed.{' '}
            <a href="/#components" className="text-fg">
              See all components
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
