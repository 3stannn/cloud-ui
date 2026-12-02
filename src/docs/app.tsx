import { lazy, Suspense, useEffect } from 'react'
import { ThemeProvider, useTheme } from '@/hooks/use-theme'
import { playSquish } from '@/sounds/squish/squish'
import { Footer, Nav } from './brand'
import { BuddyProvider } from './buddy'
import { Button, Tooltip } from './chrome'
import { ThemeIcon } from './icons'
import { ComponentPage } from './component-page'
import { scrollToHash, usePath } from './router'
import { UiPage } from './ui-page'

// Loaded on its own: it carries every Lucide icon.
const IconsPage = lazy(() => import('./icons-page'))

const PAGES = [
  { href: '/', label: 'Components' },
  { href: '/icons', label: 'Icons' },
  { href: '/license', label: 'License' },
  { href: '/sign-in', label: 'Sign in' },
]

export function App() {
  const path = usePath()
  const page = /^\/icons\/?$/.test(path) ? '/icons' : '/'
  const componentId = /^\/components\/([^/]+)\/?$/.exec(path)?.[1]
  const view = componentId ? `/components/${componentId}` : page

  useEffect(() => {
    scrollToHash()
  }, [view])

  return (
    <ThemeProvider>
      {/* Also renders the site-wide cloud buddy, which pages can call over to a perch. */}
      <BuddyProvider>
        <Nav
          brand={{ name: 'CloudUI', href: '/' }}
          links={PAGES.map((p) => ({ ...p, current: p.href === page }))}
          cta={{ label: 'Go Pro', href: '/pro' }}
          actions={<NavActions />}
        />
        {/* Keyed by page kind, not component id: switching components swaps content in place instead of replaying the page entrance. */}
        <main key={componentId ? 'component' : page} className="animate-fade-up">
          {componentId ? (
            <ComponentPage id={componentId} />
          ) : page === '/icons' ? (
            <Suspense fallback={<div className="min-h-svh" />}>
              <IconsPage />
            </Suspense>
          ) : (
            <UiPage />
          )}
        </main>
        <Footer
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
              links: [{ label: 'Get started', href: '/#start' }],
            },
            {
              title: 'Pro',
              links: [
                { label: 'License', href: '/license' },
                { label: 'Go Pro', href: '/pro' },
              ],
            },
          ]}
          copyright={`© ${new Date().getFullYear()} CloudUI`}
        />
      </BuddyProvider>
    </ThemeProvider>
  )
}

function NavActions() {
  const { mode, setTheme } = useTheme()
  return (
    <div className="nav-actions">
      <Tooltip content={mode === 'dark' ? 'Light theme' : 'Dark theme'} side="bottom" align="end">
        <Button
          variant="quiet"
          size="icon"
          className="size-8 after:absolute after:-inset-2 after:content-['']"
          aria-label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            // The icon morphs sun to moon, so it squishes like a Soft Icon: up to light, down to dark.
            playSquish(mode === 'dark' ? undefined : { bend: -3, pitch: -2 }, e.currentTarget)
            setTheme(mode === 'dark' ? 'light' : 'dark', { x: r.left + r.width / 2, y: r.top + r.height / 2 })
          }}
        >
          <ThemeIcon dark={mode === 'dark'} size={16} />
        </Button>
      </Tooltip>
    </div>
  )
}
