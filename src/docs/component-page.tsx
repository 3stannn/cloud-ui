import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { playSquish } from '@/sounds/squish/squish'
import { ThemeScope, useTheme } from '@/hooks/use-theme'
import { SegmentedControl } from '@/components/segmented-control/segmented-control'
import { cn } from '@/lib/cn'
import { Button, Segmented } from './chrome'
import { Snippet } from './code-viewer'
import { ArrowRight, Close, CopyCheck, Expand, Lock } from './icons'
import { componentCategories, componentEntries, defaultOptions, isPro, sounds, type ComponentEntry } from './registry'
import { npmDeps, PACKAGE, packageUsage, withDeps } from './source'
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
  const pro = isPro(entry)
  // Free components come from npm, so their usage imports from the package; Pro ones are copied in.
  const usage = pro ? entry.usage(options) : packageUsage(entry.usage(options))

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
            <h1 className="text-[24px] font-bold leading-[1.15] tracking-[-0.02em]">{entry.name}</h1>
            {pro && <span className="text-[12px] font-extrabold">Pro</span>}
          </div>
          <div className="flex gap-2">
            <CopyAction text={usage} label="Copy usage" variant="soft" />
            {pro ? (
              <a
                href={PRICING}
                className="inline-flex h-8 items-center gap-2 rounded-xl bg-primary px-3 text-[12px] font-bold leading-none text-on-primary transition-[background-color,scale] duration-200 ease-glide hover:bg-primary-hover active:scale-[0.97]"
              >
                <Lock width={12} height={12} />
                Get Pro for the code
              </a>
            ) : (
              <CopyAction text={INSTALL} label="Copy install" variant="dark" />
            )}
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
            <h2 id="options-title" className="text-[16px] font-bold">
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
          <h2 id="code-title" className="text-[16px] font-bold">
            Code
          </h2>
          <p className="mt-1 text-[12px] text-muted">
            {pro
              ? 'Usage for the options above. The source comes with the Pro license.'
              : `Usage for the options above. It comes with ${PACKAGE} from npm.`}
          </p>
          <Snippet code={usage} radius="var(--card-radius)" className="mt-3 bg-surface pl-4" />
          {pro && (
            <div className="mt-3">
              <LockedCode files={files} />
            </div>
          )}
        </section>
      </div>

      <InfoPanel entry={entry} files={files} pro={pro} />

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
      <div className="scroll-fade sticky top-[calc(var(--nav-height)+16px)] grid max-h-[calc(100svh-var(--nav-height)-32px)] gap-6 overflow-y-auto pb-6">
        <a
          href="/#components"
          className="grid h-8 place-items-center rounded-xl bg-soft text-[12px] font-bold text-fg transition-colors duration-200 hover:bg-soft-hover"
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
                      c.id === active ? 'bg-primary font-bold text-on-primary' : 'text-fg-2 hover:bg-soft hover:text-fg',
                    )}
                  >
                    {c.name}
                    {isPro(c) && <span className="text-[12px] font-extrabold">Pro</span>}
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

function InfoPanel({ entry, files, pro }: { entry: ComponentEntry; files: string[]; pro: boolean }) {
  const packages = npmDeps(files)
  const soundNames = [entry.sound ?? []].flat().flatMap((id) => sounds.find((s) => s.id === id)?.name ?? [])
  const rows: { label: string; value: ReactNode }[] = [
    { label: 'Category', value: entry.category },
    { label: 'Made for', value: 'React and Tailwind v4' },
    {
      label: soundNames.length > 1 ? 'Sounds' : 'Sound',
      value: soundNames.length ? soundNames.join(', ') : 'None',
    },
    // Copied-in Pro files need their own npm packages; the free package brings its own.
    ...(pro
      ? [
          { label: 'Files', value: files.length },
          { label: 'Needs', value: packages.length ? packages.join(', ') : 'Nothing else' },
        ]
      : [{ label: 'Package', value: PACKAGE }]),
  ]
  return (
    <aside className="grid content-start gap-4 lg:col-start-2 xl:col-start-auto">
      <div className="xl:sticky xl:top-[calc(var(--nav-height)+16px)] grid gap-3">
        <dl className="divide-y divide-line rounded-card bg-surface px-4 py-1">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-4 py-2 text-[12px]">
              <dt className="text-muted">{r.label}</dt>
              <dd className="text-right font-bold text-fg-2">{r.value}</dd>
            </div>
          ))}
        </dl>
        {pro ? (
          <div className="rounded-card bg-surface p-2">
            <div className="px-3 pt-2">
              <p className="flex items-center gap-2 text-[12px] font-bold">
                <Lock width={12} height={12} />
                Pro component
              </p>
              <p className="mt-0.5 text-[12px] text-muted text-pretty">
                Try it here for free. The source and the add command come with the one-time Pro license.
              </p>
            </div>
            <a
              href={PRICING}
              className="mt-2 flex h-8 items-center justify-center gap-2 rounded-[calc(var(--card-radius)-8px)] bg-primary text-[12px] font-bold text-on-primary transition-colors duration-200 hover:bg-primary-hover"
            >
              Get Pro
              <ArrowRight width={12} height={12} />
            </a>
          </div>
        ) : (
        /* 8px frame so the snippet can round at card radius minus 8px; the text gets the other 12px. */
        <div className="rounded-card bg-surface p-2">
          <div className="px-3 pt-2">
            <p className="text-[12px] font-bold">Add it to your app</p>
            <p className="mt-0.5 text-[12px] text-muted text-pretty">
              Install once, then import <span className="font-bold text-fg-2">cloudui-react/styles</span> in your CSS.{' '}
              <a href="/docs/quick-start" className="font-bold text-fg-2 transition-colors duration-200 hover:text-fg">
                Setup
              </a>
            </p>
          </div>
          <Snippet code={INSTALL} radius="calc(var(--card-radius) - 8px)" stacked className="mt-2 bg-raised" />
        </div>
        )}
      </div>
    </aside>
  )
}

/* ───────── Locked code ───────── */

const PRICING = '/#pricing'
const INSTALL = `npm i ${PACKAGE}`

/**
 * Stands in for the code viewer on a Pro component: a Buy Pro card in place of the source.
 * The real source isn't in the site bundle at all (see lockPro in vite.config.ts).
 */
function LockedCode({ files }: { files: string[] }) {
  return (
    <div className="min-w-0 rounded-card bg-surface p-4">
      <div className="grid min-h-80 place-items-center">
        <div className="grid max-w-[40ch] justify-items-center rounded-card bg-raised p-6 text-center shadow-[inset_0_0_0_1px_var(--line)]">
          <span className="grid size-12 place-items-center rounded-2xl bg-soft text-fg">
            <Lock width={24} height={24} />
          </span>
          <p className="mt-4 text-[16px] font-bold">Unlock the code with Pro</p>
          <p className="mt-1 text-[12px] text-muted text-pretty">
            {files.length === 1 ? 'One file' : `${files.length} files`}, yours to copy and keep. Pay once, no subscription.
          </p>
          <a
            href={PRICING}
            className="mt-4 inline-flex h-8 items-center gap-2 rounded-xl bg-primary px-4 text-[12px] font-bold text-on-primary transition-[background-color,scale] duration-200 ease-glide hover:bg-primary-hover active:scale-[0.97]"
          >
            Buy Pro
            <ArrowRight width={12} height={12} />
          </a>
        </div>
      </div>
    </div>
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
    <ThemeScope theme={stage} role="dialog" aria-modal="true" aria-label={`${title} preview`} className="fixed inset-0 z-100 grid animate-fade-up place-items-center font-normal">
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4">
        <p className="text-[12px] font-bold text-fg-2">{title}</p>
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
          <h1 className="text-[16px] font-bold">No component here</h1>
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
