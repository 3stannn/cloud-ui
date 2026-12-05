import { lazy, Suspense, useEffect } from 'react'
import { ThemeProvider, useTheme } from '@/hooks/use-theme'
import { playSquish } from '@/sounds/squish/squish'
import { Footer, Logo, Nav } from './brand'
import { BuddyProvider } from './buddy'
import { Button } from './chrome'
import { ThemeIcon } from './icons'
import { ComponentPage } from './component-page'
import { DocsPage } from './docs-page'
import { componentCategories, componentEntries } from './registry'
import { scrollToHash, usePath } from './router'
import { TooltipLayer } from './tooltips'
import { UiPage } from './ui-page'

// Loaded on its own: it carries every Lucide icon.
const IconsPage = lazy(() => import('./icons-page'))

// The nav's Components link opens the docs on the first component in the side list.
const firstComponent = componentCategories.flatMap((cat) => componentEntries.filter((c) => c.category === cat))[0]

const GITHUB = 'https://github.com/3stannn/thock-ui'

const PAGES = [
  { href: `/components/${firstComponent.id}`, label: 'Components' },
  { href: '/docs', label: 'Docs' },
  { href: '/icons', label: 'Icons' },
]

export function App() {
  const path = usePath()
  const docSlug = /^\/docs(?:\/([^/]+))?\/?$/.exec(path)
  const page = /^\/icons\/?$/.test(path) ? '/icons' : docSlug ? '/docs' : '/'
  const componentId = /^\/components\/([^/]+)\/?$/.exec(path)?.[1]
  const view = componentId ? `/components/${componentId}` : docSlug ? path : page

  useEffect(() => {
    scrollToHash()
  }, [view])

  return (
    <ThemeProvider>
      {/* Also renders the site-wide cloud buddy, which pages can call over to a perch. */}
      <BuddyProvider>
        <Nav
          brand={{ name: 'CloudUI', href: '/', mark: <Logo /> }}
          links={PAGES.map((p) => ({ ...p, current: componentId ? p.label === 'Components' : p.href === page }))}
          cta={{ label: 'GitHub', href: GITHUB, external: true }}
          actions={<NavActions />}
        />
        {/* Keyed by page kind, not component id or docs page: switching between them swaps content in place instead of replaying the page entrance. */}
        <main key={componentId ? 'component' : page} className="animate-cui-fade-up">
          {componentId ? (
            <ComponentPage id={componentId} />
          ) : docSlug ? (
            <DocsPage slug={docSlug[1] ?? 'introduction'} />
          ) : page === '/icons' ? (
            <Suspense fallback={<div className="min-h-svh" />}>
              <IconsPage />
            </Suspense>
          ) : (
            <UiPage />
          )}
        </main>
        <Footer
          // In the left column, above the copyright: the brand slot would sit mid-row in this layout.
          aside={
            <a href="/" className="footer-logo font-bold">
              <Logo />
              CloudUI
            </a>
          }
          columns={[
            {
              title: 'Library',
              links: [
                { label: 'Components', href: '/' },
                { label: 'Icons', href: '/icons' },
              ],
            },
            {
              title: 'Docs',
              links: [
                { label: 'Introduction', href: '/docs' },
                { label: 'Quick start', href: '/docs/quick-start' },
                { label: 'CLI', href: '/docs/cli' },
              ],
            },
            {
              title: 'Open source',
              links: [
                { label: 'GitHub', href: GITHUB, external: true },
                { label: 'npm', href: 'https://www.npmjs.com/package/cloudui-react', external: true },
              ],
            },
          ]}
          copyright={`© ${new Date().getFullYear()} CloudUI · Made by Thristan Dave Bumagat`}
          wordmark="CLOUDUI"
        />
        {/* Any element with data-tooltip gets the site's tooltip. */}
        <TooltipLayer />
      </BuddyProvider>
    </ThemeProvider>
  )
}

function NavActions() {
  const { mode, setTheme } = useTheme()
  return (
    <div className="nav-actions">
      <Button
        variant="quiet"
        size="icon"
        className="size-8 after:absolute after:-inset-2 after:content-['']"
        aria-label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        data-tooltip={mode === 'dark' ? 'Light theme' : 'Dark theme'}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          // The icon morphs sun to moon, so it squishes like a Cloud Icon: up to light, down to dark.
          playSquish(mode === 'dark' ? undefined : { bend: -3, pitch: -2 }, e.currentTarget)
          setTheme(mode === 'dark' ? 'light' : 'dark', { x: r.left + r.width / 2, y: r.top + r.height / 2 })
        }}
      >
        <ThemeIcon dark={mode === 'dark'} size={16} />
      </Button>
    </div>
  )
}
