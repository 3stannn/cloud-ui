// The Docs pages (/docs and /docs/<slug>): a side list of pages, the page itself, and what's on it.
// Every page is data below; lists of components, sounds, hooks and themes come from the registry, so they stay current.
import { useEffect, useState, type ReactNode } from 'react'
import { Dropdown } from '@/components/dropdown/dropdown'
import { glyph, SoftGlyph, SoftIcon, softIcons, type SoftIconShape } from '@/components/soft-icon/soft-icon'
import { useIndicator } from '@/hooks/use-indicator'
import { cn } from '@/lib/cn'
import { playSound } from '@/lib/sound'
import { themes } from '@/lib/themes'
import { playHover } from '@/sounds/hover/hover'
import { Button } from './chrome'
import { Snippet } from './code-viewer'
import { Play } from './icons'
import { componentCategories, componentEntries, hookEntries, isPro, sounds } from './registry'
import { navigate } from './router'

/* ───────── Pages ───────── */

interface DocSection {
  id: string
  title: string
  body: ReactNode
}

interface DocPage {
  slug: string
  title: string
  group: (typeof GROUPS)[number]
  icon: SoftIconShape
  lede: ReactNode
  sections: DocSection[]
}

const GROUPS = ['Getting started', 'Foundations'] as const

// Lucide paths (lucide.dev, ISC), as the Icons page draws them in the soft look.
const ICONS = {
  book: glyph('M12 5v16', 'M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z'),
  rocket: glyph(
    'M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5',
    'M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09',
    'M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z',
    'M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05',
  ),
  component: glyph(
    'M15.536 11.293a1 1 0 0 0 0 1.414l2.376 2.377a1 1 0 0 0 1.414 0l2.377-2.377a1 1 0 0 0 0-1.414l-2.377-2.377a1 1 0 0 0-1.414 0z',
    'M2.297 11.293a1 1 0 0 0 0 1.414l2.377 2.377a1 1 0 0 0 1.414 0l2.377-2.377a1 1 0 0 0 0-1.414L6.088 8.916a1 1 0 0 0-1.414 0z',
    'M8.916 17.912a1 1 0 0 0 0 1.415l2.377 2.376a1 1 0 0 0 1.414 0l2.377-2.376a1 1 0 0 0 0-1.415l-2.377-2.376a1 1 0 0 0-1.414 0z',
    'M8.916 4.674a1 1 0 0 0 0 1.414l2.377 2.376a1 1 0 0 0 1.414 0l2.377-2.376a1 1 0 0 0 0-1.414l-2.377-2.377a1 1 0 0 0-1.414 0z',
  ),
  terminal: glyph('M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2Z', 'm7 11 2-2-2-2', 'M11 13h4'),
  layers: glyph(
    'M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z',
    'M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12',
    'M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17',
  ),
  ruler: glyph(
    'M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z',
    'm14.5 12.5 2-2',
    'm11.5 9.5 2-2',
    'm8.5 6.5 2-2',
    'm17.5 15.5 2-2',
  ),
  palette: glyph(
    'M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z',
    'M13 6.5a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0Z',
    'M17 10.5a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0Z',
    'M6 12.5a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0Z',
    'M8 7.5a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0Z',
  ),
  sound: glyph(...softIcons.volume.from),
  bolt: glyph(...softIcons.spark.from),
  shapes: glyph(
    'M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z',
    'M4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1Z',
    'M14 17.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0Z',
  ),
  hook: glyph('m17.586 11.414-5.93 5.93a1 1 0 0 1-8-8l3.137-3.137a.707.707 0 0 1 1.207.5V10', 'M20.414 8.586 22 7', 'M17 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z'),
} satisfies Record<string, SoftIconShape>

const slugOf = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const categories = componentCategories.map((cat) => ({ cat, items: componentEntries.filter((c) => c.category === cat) })).filter((g) => g.items.length)

const DOCS: DocPage[] = [
  {
    slug: 'introduction',
    title: 'Introduction',
    group: 'Getting started',
    icon: ICONS.book,
    lede: 'CloudUI is a set of React components for Tailwind CSS v4 that you copy into your app and own: springy motion, small hooks, adaptive themes, and sounds synthesized in code.',
    sections: [
      {
        id: 'at-a-glance',
        title: 'At a glance',
        body: (
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { value: componentEntries.length, label: 'Components' },
              { value: sounds.length, label: 'Sounds' },
              { value: hookEntries.length, label: 'Hooks' },
              { value: themes.length, label: 'Themes' },
            ].map((s) => (
              <li key={s.label} className="rounded-2xl bg-surface p-4">
                <p className="text-[24px] font-bold leading-none tracking-[-0.02em] tabular-nums">{s.value}</p>
                <p className="mt-2 text-[12px] text-muted">{s.label}</p>
              </li>
            ))}
          </ul>
        ),
      },
      {
        id: 'how-it-works',
        title: 'How it works',
        body: (
          <>
            <Points
              items={[
                <>
                  <b>Copy, don't install.</b> Components land in your <C>src</C> folder as plain <C>.tsx</C> files. Change anything; there is no package to update around you.
                </>,
                <>
                  <b>One folder per piece.</b> Each component, sound and hook lives in its own folder with only the files it needs, and imports the rest through the <C>@/</C> alias.
                </>,
                <>
                  <b>Sound is a choice.</b> Most components stay silent and hand you the moment to play one (<C>onClick</C>, <C>onValueChange</C>). Copy Button, Soft Icon and Cloud Buddy play their own and take <C>sound={'{false}'}</C>.
                </>,
                <>
                  <b>Themes are CSS variables.</b> Every color comes from a token, so a theme switch or your own palette reaches every component at once.
                </>,
              ]}
            />
          </>
        ),
      },
      {
        id: 'built-on',
        title: 'Built on',
        body: (
          <Table
            head={['Piece', 'Why']}
            rows={[
              ['React 19', 'Components are function components with hooks. Refs are passed as props.'],
              ['Tailwind CSS v4', 'Styles are utility classes; tokens live in one CSS file with @theme.'],
              ['Web Audio API', 'Sounds are scheduled oscillators and filtered noise. No audio files.'],
              ['clsx + tailwind-merge', 'The only runtime packages, behind the cn() helper.'],
            ]}
          />
        ),
      },
      {
        id: 'next-steps',
        title: 'Next steps',
        body: (
          <P>
            Set up your app in the <A to="quick-start">Quick start</A>, browse the <A to="components">Components</A>, or read the <A to="principles">Design principles</A> to see the rules everything follows.
          </P>
        ),
      },
    ],
  },
  {
    slug: 'quick-start',
    title: 'Quick start',
    group: 'Getting started',
    icon: ICONS.rocket,
    lede: 'There is no package to install: you copy files and own them. Add CloudUI to a React 19 and Tailwind CSS v4 app in four steps.',
    sections: [
      {
        id: 'install',
        title: '1. Install the helpers',
        body: (
          <>
            <P>Two tiny packages merge class names. Everything else is code you copy.</P>
            <Code code="npm i clsx tailwind-merge" />
          </>
        ),
      },
      {
        id: 'alias',
        title: '2. Point @/ at src',
        body: (
          <>
            <P>
              Files import each other through <C>@/</C>, which means your <C>src</C> folder. Tell TypeScript, then your bundler.
            </P>
            <Code code={'// tsconfig.json\n{\n  "compilerOptions": {\n    "paths": { "@/*": ["./src/*"] }\n  }\n}'} />
            <Code
              code={
                "// vite.config.ts\nimport { fileURLToPath } from 'node:url'\n\nexport default defineConfig({\n  resolve: {\n    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },\n  },\n})"
              }
            />
          </>
        ),
      },
      {
        id: 'tokens',
        title: '3. Import the tokens',
        body: (
          <>
            <P>
              Copy <C>src/styles/cloud-ui.css</C> into your app and import it right after Tailwind. It holds the themes, the easings and the base styles.
            </P>
            <Code code={'@import "tailwindcss";\n@import "./styles/cloud-ui.css";'} />
            <P>
              The tokens set Inter Tight as the sans font. Load it, or text falls back to the system font.
            </P>
            <Code code={'<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@100..900&display=swap" rel="stylesheet" />'} />
          </>
        ),
      },
      {
        id: 'first-component',
        title: '4. Add your first component',
        body: (
          <>
            <P>
              From a clone of this repo, copy the Button and the Click sound. The <A to="cli">CLI</A> brings every file they import.
            </P>
            <Code code="npm run add -- button click --to ../my-app/src" />
            <Code
              code={
                "import { Button } from '@/components/button/button'\nimport { playClick } from '@/sounds/click/click'\n\nexport function Save() {\n  return <Button onClick={() => playClick()}>Save</Button>\n}"
              }
            />
            <P>
              No clone? Open any component's page from <A to="components">Components</A> and copy the file from its Code section.
            </P>
          </>
        ),
      },
    ],
  },
  {
    slug: 'components',
    title: 'Components',
    group: 'Getting started',
    icon: ICONS.component,
    lede: `${componentEntries.length} components in ${categories.length} groups. Each has a page with a live preview, options, usage and its source.`,
    sections: [
      ...categories.map((g) => ({
        id: slugOf(g.cat),
        title: g.cat,
        body: (
          <ul className="mt-4 divide-y divide-line rounded-2xl bg-surface">
            {g.items.map((c) => (
              <li key={c.id}>
                <a href={`/components/${c.id}`} className="group flex items-baseline gap-4 px-4 py-3">
                  <span className="flex w-32 shrink-0 items-center gap-2 text-[12px] font-bold text-fg transition-colors group-hover:text-fg-2 sm:w-40">
                    {c.name}
                    {isPro(c) && <span className="font-extrabold">Pro</span>}
                  </span>
                  <span className="min-w-0 text-[12px] text-muted text-pretty">{c.description}</span>
                </a>
              </li>
            ))}
          </ul>
        ),
      })),
      {
        id: 'anatomy',
        title: 'Anatomy of a folder',
        body: (
          <>
            <P>A component's folder holds only what it uses. The CLI copies everything but the docs file.</P>
            <Code
              code={'src/components/button/\n  button.tsx         the component (what you copy)\n  button.css         only if it needs its own CSS\n  button.docs.tsx    its demo for this site'}
            />
          </>
        ),
      },
      {
        id: 'pro',
        title: 'Free and Pro',
        body: (
          <P>
            Components marked Pro come with the one-time Pro license; the rest are free. Every one works the same way once it's in your app. See <a href="/#pricing" className="font-bold text-fg underline decoration-line underline-offset-4 hover:decoration-fg">pricing</a>.
          </P>
        ),
      },
    ],
  },
  {
    slug: 'cli',
    title: 'CLI',
    group: 'Getting started',
    icon: ICONS.terminal,
    lede: (
      <>
        <C>npm run add</C> copies components, sounds and hooks into your app, with every file they import.
      </>
    ),
    sections: [
      {
        id: 'usage',
        title: 'Usage',
        body: (
          <>
            <P>Run it from a clone of this repo; CloudUI isn't on npm yet.</P>
            <Code code="npm run add -- <name...> [--to <your-app>/src] [--force]" />
            <Code
              code={
                '# a component, a sound, a hook\nnpm run add -- button --to ../my-app/src\nnpm run add -- click --to ../my-app/src\nnpm run add -- use-sound --to ../my-app/src\n\n# every component and sound\nnpm run add -- all --to ../my-app/src\n\n# every name you can pass\nnpm run add -- --list'
              }
            />
          </>
        ),
      },
      {
        id: 'options',
        title: 'Options',
        body: (
          <Table
            head={['Argument', 'What it does']}
            rows={[
              [<C>name</C>, 'A component or sound folder (rim-button, click) or a hook file (use-theme). Pass several at once.'],
              [<C>all</C>, 'Every component and sound. Hooks come along with whatever imports them.'],
              [<C>theme</C>, 'Only the tokens file, styles/cloud-ui.css.'],
              [<C>--to</C>, 'The folder your @/ alias points at. Defaults to ./src of the current folder.'],
              [<C>--force</C>, 'Overwrite files that already exist. Without it they are skipped.'],
              [<C>--list</C>, 'Print every component, sound and hook name.'],
            ]}
          />
        ),
      },
      {
        id: 'what-it-copies',
        title: 'What it copies',
        body: (
          <>
            <P>
              The folder you name, minus its <C>.docs</C> files, then every file those import through <C>@/</C> or a relative path, keeping the same paths. The tokens file always comes too. Packages it finds are listed for you to install.
            </P>
            <Code
              code={
                '  add   ../my-app/src/components/button/button.tsx\n  add   ../my-app/src/lib/cn.ts\n  add   ../my-app/src/styles/cloud-ui.css\n\n3 file(s) copied.\nInstall: npm i clsx tailwind-merge'
              }
            />
          </>
        ),
      },
    ],
  },
  {
    slug: 'frameworks',
    title: 'Frameworks',
    group: 'Getting started',
    icon: ICONS.layers,
    lede: 'Anything that runs React 19 and Tailwind CSS v4 works. The setup is the @/ alias, plus a client boundary where your framework renders on the server.',
    sections: [
      {
        id: 'support',
        title: 'Setup by framework',
        body: (
          <Table
            head={['Framework', 'Alias', 'Notes']}
            rows={[
              ['Vite', 'resolve.alias', 'Nothing else. Use @tailwindcss/vite for Tailwind.'],
              ['Next.js', 'Set by create-next-app', 'Components use state and effects: render them in Client Components.'],
              ['React Router', 'resolve.alias', 'Vite-based, so the same as Vite.'],
              ['Astro', 'tsconfig paths', 'Hydrate with a client: directive, or components render as static HTML.'],
            ]}
          />
        ),
      },
      {
        id: 'nextjs',
        title: 'Next.js App Router',
        body: (
          <>
            <P>
              The copied files don't start with <C>"use client"</C>. Add it to the top of each file you copy, or import components only from your own Client Components.
            </P>
            <Code code={"'use client'\n\nimport { Button } from '@/components/button/button'"} />
          </>
        ),
      },
      {
        id: 'astro',
        title: 'Astro',
        body: (
          <>
            <P>Astro renders React to HTML and ships no JavaScript unless asked. Interactive components and sounds need hydrating.</P>
            <Code code={'<Button client:load>Save</Button>'} />
          </>
        ),
      },
    ],
  },
  {
    slug: 'principles',
    title: 'Design principles',
    group: 'Foundations',
    icon: ICONS.ruler,
    lede: 'The rules every component follows, so anything you copy sits right next to the rest.',
    sections: [
      {
        id: 'monochrome',
        title: 'Monochrome first',
        body: (
          <P>
            Black, white and grays carry the interface. Color is kept for meaning: the accent marks focus and a few on states, and success, warning and danger mark status.
          </P>
        ),
      },
      {
        id: 'scale',
        title: 'One size scale',
        body: (
          <>
            <P>
              The scale starts at 12: 12, 16, 24 and 32, then steps of 16. Icons and text never go smaller. Text uses 12, 14, 16, 24 and 32, and controls are 24, 32 or 48 tall. Spacing and radius can also tighten to 2, 4 or 8.
            </P>
            <div className="mt-4 flex flex-wrap items-end gap-4 rounded-2xl bg-surface p-4">
              {[12, 16, 24, 32, 48, 64].map((s) => (
                <div key={s} className="grid justify-items-center gap-2">
                  <SoftGlyph icon={ICONS.bolt} size={s} className="text-fg" />
                  <span className="text-[12px] tabular-nums text-muted">{s}</span>
                </div>
              ))}
            </div>
          </>
        ),
      },
      {
        id: 'concentric',
        title: 'Concentric corners',
        body: (
          <>
            <P>
              Anything inside a rounded box takes the outer radius minus the padding between them, so the curves stay parallel. Cards round at 24px in every theme.
            </P>
            <div className="mt-4 max-w-80 rounded-3xl bg-surface p-2">
              <div className="grid h-24 place-items-center rounded-2xl bg-raised text-[12px] text-muted shadow-[inset_0_0_0_1px_var(--line)]">24 − 8 padding = 16</div>
            </div>
          </>
        ),
      },
      {
        id: 'type',
        title: 'One typeface',
        body: <P>Inter Tight sets every label, heading and line of UI text. A monospace face appears only for real code.</P>,
      },
      {
        id: 'motion',
        title: 'Short, springy motion',
        body: (
          <>
            <Table
              head={['Token', 'Curve', 'Use']}
              rows={[
                [<C>ease-glide</C>, 'cubic-bezier(0.22, 1, 0.36, 1)', 'Almost everything: fades, slides, color.'],
                [<C>ease-spring</C>, 'cubic-bezier(0.34, 1.3, 0.5, 1)', 'Things that land: pills, menus opening.'],
              ]}
            />
            <P>When the system asks for reduced motion, the tokens cut animations and transitions to nothing, and the theme switch skips its reveal.</P>
          </>
        ),
      },
      {
        id: 'sound',
        title: 'Sound as foley',
        body: (
          <P>
            Sounds are quiet and modeled on real materials: wood, brass, felt. Each plays from where it happens on screen, varies a hair each time, and obeys one global on/off and volume.
          </P>
        ),
      },
    ],
  },
  {
    slug: 'theming',
    title: 'Theming',
    group: 'Foundations',
    icon: ICONS.palette,
    lede: (
      <>
        Themes are CSS variables scoped by <C>data-theme</C>. {themes.length} ship with CloudUI; add your own by copying a block.
      </>
    ),
    sections: [
      {
        id: 'tokens',
        title: 'Tokens',
        body: (
          <Table
            head={['Token', 'Used for']}
            rows={[
              [<C>--canvas</C>, 'The page'],
              [<C>--surface</C>, 'Cards, panels, lists'],
              [<C>--raised</C>, 'Things above a surface: inputs, pills, dialogs'],
              [<C>--soft</C>, 'Tracks, quiet fills, hover pills'],
              [<C>--fg / --fg-2 / --muted</C>, 'Primary text, secondary text, captions'],
              [<C>--line</C>, 'Hairlines'],
              [<C>--primary</C>, 'The solid button, with --on-primary on top'],
              [<C>--accent</C>, 'Focus, checks, selection'],
              [<C>--success / --warning / --danger</C>, 'Status'],
              [<C>--card-radius</C>, '24px, the outer corner everything nests in'],
            ]}
          />
        ),
      },
      {
        id: 'switching',
        title: 'Switching themes',
        body: (
          <>
            <P>
              Wrap your app in <C>ThemeProvider</C> and read it with <C>useTheme</C>. The choice is saved, and <C>'system'</C> follows the OS. Pass a point and the new theme spreads from it in a circle.
            </P>
            <Code
              code={
                "import { ThemeProvider, useTheme } from '@/hooks/use-theme'\n\nfunction ThemeSwitch() {\n  const { mode, setTheme } = useTheme()\n  return (\n    <button onClick={(e) => setTheme(mode === 'dark' ? 'light' : 'dark', { x: e.clientX, y: e.clientY })}>\n      Switch theme\n    </button>\n  )\n}"
              }
            />
            <P>
              <C>setAccent('#0a7d5a')</C> swaps the accent and picks readable text for it. <C>{'<ThemeScope theme="dark">'}</C> renders one part of the page in another theme.
            </P>
          </>
        ),
      },
      {
        id: 'add-a-theme',
        title: 'Add a theme',
        body: (
          <P>
            Copy a <C>[data-theme]</C> block in <C>cloud-ui.css</C>, rename it and change the values, then add it to <C>src/lib/themes.ts</C> with its mode. Tailwind's <C>dark:</C> variant follows the mode, not the OS.
          </P>
        ),
      },
    ],
  },
  {
    slug: 'sounds',
    title: 'Sounds',
    group: 'Foundations',
    icon: ICONS.sound,
    lede: 'Every sound is a few lines of Web Audio code. There are no audio files: copy the sound and it plays.',
    sections: [
      {
        id: 'the-set',
        title: 'The set',
        body: <SoundList />,
      },
      {
        id: 'playing',
        title: 'Playing a sound',
        body: (
          <>
            <P>
              Each sound exports a <C>play</C> function. <C>useSound</C> adds the global switch and volume, saved for the next visit.
            </P>
            <Code
              code={
                "import { playClick } from '@/sounds/click/click'\nimport { useSound } from '@/hooks/use-sound'\n\nplayClick()                // the default\nplayClick({ pitch: 2 })    // a little higher, e.g. for on\n\nconst { enabled, setEnabled, volume, setVolume } = useSound()"
              }
            />
          </>
        ),
      },
      {
        id: 'placement',
        title: 'Where it plays from',
        body: (
          <>
            <P>
              Sounds are heard from where they happen: they follow the pointer, or the focused element from the keyboard. A sound on the left reaches your left ear first and a little
              brighter, as a real one beside you would, so it sits in its place on headphones and speakers alike. Pass a place as the last argument to choose.
            </P>
            <Code
              code={
                'playClick(undefined, -0.5)                // a pan, -1 left to 1 right\nplayClick(undefined, buttonRef.current)   // an element\'s middle\nplayClick(undefined, { element: track, fraction: 0.25 })   // along an element'
              }
            />
          </>
        ),
      },
      {
        id: 'browser-rules',
        title: 'Browser rules',
        body: (
          <Points
            items={[
              'Browsers keep audio locked until the first click or key press, so the first sound must come from one.',
              <>
                Play hover sounds only for <C>pointerType === 'mouse'</C>: a tap would play hover on top of the click.
              </>,
              'Repeats of one sound closer than 18ms apart are dropped, so a fast drag never turns into a buzz.',
            ]}
          />
        ),
      },
      {
        id: 'your-own',
        title: 'Make your own',
        body: (
          <Code
            code={
              "import { defineSound, envelope } from '@/lib/sound'\n\nexport const pop = defineSound({\n  duration: 0.08, // seconds, tail included\n  schedule(ac, destination, when) {\n    const osc = ac.createOscillator()\n    const gain = ac.createGain()\n    envelope(gain.gain, when, 0.002, 0.5, when + 0.07)\n    osc.connect(gain).connect(destination)\n    osc.start(when)\n    osc.stop(when + 0.08)\n  },\n})"
            }
          />
        ),
      },
    ],
  },
  {
    slug: 'icons',
    title: 'Icons',
    group: 'Foundations',
    icon: ICONS.shapes,
    lede: 'Soft Icons are filled, soft-cornered icons that morph from one shape into another, with a squish you can hear.',
    sections: [
      {
        id: 'pairs',
        title: 'Hand-made pairs',
        body: (
          <>
            <P>Press one to morph it.</P>
            <ul className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(48px,1fr))] gap-2 rounded-2xl bg-surface p-2">
              {Object.entries(softIcons).map(([name, icon]) => (
                <li key={name} className="grid justify-items-center gap-1 pb-2">
                  <SoftIcon icon={icon} aria-label={name} />
                  <span className="text-[12px] text-muted">{name}</span>
                </li>
              ))}
            </ul>
          </>
        ),
      },
      {
        id: 'usage',
        title: 'Usage',
        body: (
          <>
            <P>
              <C>SoftIcon</C> is a toggle button that morphs and plays Squish. <C>SoftGlyph</C> is the drawing alone, silent and decorative, for your own buttons and links. <C>glyph()</C> turns any paths on a 24 grid into an icon.
            </P>
            <Code
              code={
                "import { glyph, SoftGlyph, SoftIcon, softIcons } from '@/components/soft-icon/soft-icon'\n\n<SoftIcon icon={softIcons.play} aria-label=\"Play\" />\n<SoftGlyph icon={glyph('M5 12h14', 'm12 5 7 7-7 7')} size={16} />"
              }
            />
          </>
        ),
      },
      {
        id: 'any-icon',
        title: 'Any Lucide icon',
        body: (
          <P>
            The <a href="/icons" className="font-bold text-fg underline decoration-line underline-offset-4 hover:decoration-fg">Icons page</a> draws every Lucide icon in the soft look and turns any two of them into a morphing pair, with the code to copy.
          </P>
        ),
      },
    ],
  },
  {
    slug: 'hooks',
    title: 'Hooks',
    group: 'Foundations',
    icon: ICONS.hook,
    lede: 'Small hooks the components share. Each is one file you can copy on its own.',
    sections: [
      {
        id: 'all-hooks',
        title: 'All hooks',
        body: <Table head={['Hook', 'What it does']} rows={hookEntries.map((h) => [<C>{h.name}</C>, h.description])} />,
      },
      {
        id: 'copy-a-hook',
        title: 'Copy one',
        body: (
          <>
            <P>Name it by its file.</P>
            <Code code="npm run add -- use-copy-to-clipboard --to ../my-app/src" />
          </>
        ),
      },
    ],
  },
]

const hrefOf = (slug: string) => (slug === DOCS[0].slug ? '/docs' : `/docs/${slug}`)

/* ───────── Page ───────── */

export function DocsPage({ slug }: { slug: string }) {
  const index = DOCS.findIndex((d) => d.slug === slug)
  const page = DOCS[index]

  useEffect(() => {
    document.title = `${page?.title ?? 'Docs'} · CloudUI`
    return () => {
      document.title = 'CloudUI'
    }
  }, [page?.title])

  return (
    <div className="container wide grid grid-cols-[minmax(0,1fr)] gap-12 pt-4 md:pt-8 lg:grid-cols-[192px_minmax(0,1fr)] xl:grid-cols-[192px_minmax(0,1fr)_192px]">
      <DocsNav active={slug} />
      {page ? (
        <>
          <article className="min-w-0 max-w-176">
            <Dropdown
              label="Docs page"
              value={page.slug}
              onValueChange={(s) => navigate(hrefOf(s))}
              onHighlightChange={() => playHover()}
              options={DOCS.map((d) => ({ value: d.slug, label: d.title }))}
              className="mb-8 lg:hidden"
            />
            <p className="text-[12px] text-muted">
              Docs<span className="px-2">/</span>
              {page.group}
            </p>
            <h1 className="mt-2 text-[24px] font-bold leading-[1.15] tracking-[-0.02em]">{page.title}</h1>
            <p className="mt-2 max-w-[60ch] text-[16px] text-fg-2 text-pretty">{page.lede}</p>
            {page.sections.map((s) => (
              <section key={s.id} aria-labelledby={s.id} className="mt-12">
                <h2 id={s.id} className="scroll-mt-[calc(var(--nav-height)+24px)] text-[16px] font-bold">
                  {s.title}
                </h2>
                {s.body}
              </section>
            ))}
            <PrevNext prev={DOCS[index - 1]} next={DOCS[index + 1]} />
          </article>
          <OnThisPage key={page.slug} sections={page.sections} />
        </>
      ) : (
        <div className="grid min-h-80 place-items-center rounded-card bg-surface p-8 text-center">
          <div>
            <h1 className="text-[16px] font-bold">No docs page here</h1>
            <p className="mt-1 text-[12px] text-muted">
              It may have moved.{' '}
              <a href="/docs" className="text-fg">
                Start at the introduction
              </a>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

/* ───────── Side list ───────── */

function DocsNav({ active }: { active: string }) {
  // The pill glides from page to page: the list stays mounted while only the page beside it changes.
  const { containerRef, rect, animate } = useIndicator<HTMLDivElement>(active)
  return (
    <nav aria-label="Docs" className="hidden lg:block">
      <div ref={containerRef} className="scroll-fade sticky top-[calc(var(--nav-height)+16px)] grid max-h-[calc(100svh-var(--nav-height)-32px)] gap-6 overflow-y-auto pb-6">
        <span
          aria-hidden="true"
          data-keep-motion=""
          className={cn('absolute left-0 top-0 rounded-xl bg-soft', animate && 'transition-[translate,width,height] duration-450 ease-spring')}
          style={rect ? { width: rect.width, height: rect.height, translate: `${rect.x}px ${rect.y}px` } : { opacity: 0 }}
        />
        {GROUPS.map((group) => (
          <div key={group}>
            <p className="px-3 pb-2 text-[12px] text-muted">{group}</p>
            <ul className="grid gap-0.5">
              {DOCS.filter((d) => d.group === group).map((d) => {
                const on = d.slug === active
                return (
                  <li key={d.slug}>
                    <a
                      href={hrefOf(d.slug)}
                      data-indicator-key={d.slug}
                      aria-current={on ? 'page' : undefined}
                      className={cn(
                        'relative flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] transition-colors duration-200',
                        on ? 'font-bold text-fg' : 'text-fg-2 hover:text-fg',
                      )}
                    >
                      <SoftGlyph icon={d.icon} size={16} className={cn('shrink-0 transition-colors duration-200', on ? 'text-fg' : 'text-muted')} />
                      {d.title}
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  )
}

/* ───────── On this page ───────── */

function OnThisPage({ sections }: { sections: DocSection[] }) {
  const [active, setActive] = useState(sections[0]?.id)

  // The current section is the last heading that has passed a quarter of the way down the screen.
  // Checked on every scroll, so a fast jump can't skip past one.
  useEffect(() => {
    const update = () => {
      const line = window.innerHeight / 4
      let current = sections[0]?.id
      for (const s of sections) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= line) current = s.id
      }
      setActive(current)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [sections])

  return (
    <nav aria-label="On this page" className="hidden xl:block">
      <div className="sticky top-[calc(var(--nav-height)+16px)] grid gap-3">
        <p className="text-[12px] text-muted">On this page</p>
        <ul className="grid gap-2 border-l border-line">
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={active === s.id ? 'location' : undefined}
                className={cn(
                  '-ml-px block border-l pl-3 text-[12px] transition-colors duration-200',
                  active === s.id ? 'border-fg font-bold text-fg' : 'border-transparent text-muted hover:text-fg',
                )}
              >
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}

/* ───────── Previous and next ───────── */

function PrevNext({ prev, next }: { prev?: DocPage; next?: DocPage }) {
  return (
    <nav aria-label="More docs" className="mt-16 grid gap-2 border-t border-line pt-8 sm:grid-cols-2">
      {prev ? <PageLink page={prev} label="Previous" /> : <span />}
      {next && <PageLink page={next} label="Next" className="sm:text-right" />}
    </nav>
  )
}

function PageLink({ page, label, className }: { page: DocPage; label: string; className?: string }) {
  return (
    <a href={hrefOf(page.slug)} className={cn('grid gap-1 rounded-2xl bg-surface p-4 transition-colors duration-200 hover:bg-surface-hover', className)}>
      <span className="text-[12px] text-muted">{label}</span>
      <span className="text-[14px] font-bold text-fg">{page.title}</span>
    </a>
  )
}

/* ───────── Sound list ───────── */

function SoundList() {
  return (
    // 8px in from the list's 16px corner, so each play button rounds at 8px.
    <ul className="mt-4 divide-y divide-line rounded-2xl bg-surface">
      {sounds.map((s) => (
        <li key={s.id} className="flex items-center gap-3 py-2 pl-2 pr-4">
          <Button
            variant="quiet"
            size="icon"
            className="size-8 rounded-lg"
            aria-label={`Play ${s.name}`}
            data-tooltip="Play"
            onClick={(e) => playSound(s.sound, undefined, e.currentTarget)}
          >
            <Play size={12} />
          </Button>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold">{s.name}</p>
            <p className="text-[12px] text-muted text-pretty">{s.description}</p>
          </div>
          <span className="hidden shrink-0 text-[12px] text-muted sm:block">{s.category}</span>
        </li>
      ))}
    </ul>
  )
}

/* ───────── Prose ───────── */

function P({ children }: { children: ReactNode }) {
  return <p className="mt-3 max-w-[65ch] text-[14px] leading-[1.7] text-fg-2 text-pretty [&_b]:font-bold [&_b]:text-fg">{children}</p>
}

/** Inline code. */
function C({ children }: { children: ReactNode }) {
  return <code className="font-mono text-[12px] font-bold text-fg">{children}</code>
}

/** A link to another docs page. */
function A({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a href={hrefOf(to)} className="font-bold text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-fg">
      {children}
    </a>
  )
}

function Code({ code }: { code: string }) {
  return <Snippet code={code} className="mt-4 bg-surface" />
}

function Points({ items }: { items: ReactNode[] }) {
  return (
    <ul className="mt-4 grid max-w-[65ch] gap-3">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 text-[14px] leading-[1.7] text-fg-2 text-pretty [&_b]:font-bold [&_b]:text-fg">
          <span aria-hidden="true" className="mt-3 size-1 shrink-0 rounded-full bg-muted" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl bg-surface">
      <table className="w-full text-left text-[12px]">
        <thead>
          <tr className="border-b border-line text-muted">
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className={cn('px-4 py-3 align-top text-pretty', j === 0 ? 'whitespace-nowrap font-bold text-fg' : 'text-fg-2')}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
