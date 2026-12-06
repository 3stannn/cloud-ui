import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { useMediaQuery } from '@/hooks/use-media-query'
import { cn } from '@/lib/cn'
import {
  ACCENT_STORAGE_KEY,
  THEME_STORAGE_KEY,
  applyTheme,
  isThemeId,
  modeOf,
  themes,
  type ThemeId,
  type ThemeMode,
  type ThemePreference,
} from '@/lib/themes'

export interface ThemeOrigin {
  x: number
  y: number
}

interface ThemeContextValue {
  /** What the user picked, including "system". */
  theme: ThemePreference
  /** The theme actually on screen. */
  resolved: ThemeId
  mode: ThemeMode
  /** Custom accent color (hex), or null for the theme's own. */
  accent: string | null
  /** Switch theme. Pass the click point to reveal the new theme in a circle from there. */
  setTheme: (theme: ThemePreference, origin?: ThemeOrigin) => void
  setAccent: (hex: string | null) => void
  themes: typeof themes
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

/*
 * The saved choice, read as an external store: a server render, and the browser's hydration of it,
 * see nothing saved, so both draw the default and match (no hydration error); right after, the
 * browser reads what's saved. A page rendered only in the browser reads it straight away.
 * Kept in memory too, for when storage is blocked (private mode).
 */
const memory = new Map<string, string | null>()
const storageListeners = new Set<() => void>()

function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return memory.get(key) ?? null
  }
}
function write(key: string, value: string | null) {
  memory.set(key, value)
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* ignore */
  }
  storageListeners.forEach((onChange) => onChange())
}
function subscribeStorage(onChange: () => void) {
  storageListeners.add(onChange)
  // Another tab changed it.
  window.addEventListener('storage', onChange)
  return () => {
    storageListeners.delete(onChange)
    window.removeEventListener('storage', onChange)
  }
}
const useSaved = (key: string) =>
  useSyncExternalStore(
    subscribeStorage,
    () => read(key),
    () => null,
  )

const DARK_QUERY = '(prefers-color-scheme: dark)'

export function ThemeProvider({ children, defaultTheme = 'system' }: { children: ReactNode; defaultTheme?: ThemePreference }) {
  const saved = useSaved(THEME_STORAGE_KEY)
  const theme: ThemePreference = saved === 'system' || isThemeId(saved) ? saved : defaultTheme
  const accent = useSaved(ACCENT_STORAGE_KEY)
  const systemDark = useMediaQuery(DARK_QUERY)

  const resolved: ThemeId = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useLayoutEffect(() => {
    applyTheme(resolved, accent)
  }, [resolved, accent])

  const setTheme = useCallback((next: ThemePreference, origin?: ThemeOrigin) => {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!origin || !doc.startViewTransition || reduce) {
      write(THEME_STORAGE_KEY, next)
      return
    }
    const root = document.documentElement
    root.setAttribute('data-cui-theme-switching', '')
    const transition = doc.startViewTransition(() => flushSync(() => write(THEME_STORAGE_KEY, next)))
    transition.ready
      .then(() => {
        const { x, y } = origin
        const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
        )
      })
      .catch(() => {})
    transition.finished.finally(() => root.removeAttribute('data-cui-theme-switching'))
  }, [])

  const setAccent = useCallback((hex: string | null) => write(ACCENT_STORAGE_KEY, hex), [])

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, resolved, mode: modeOf(resolved), accent, setTheme, setAccent, themes }),
    [theme, resolved, accent, setTheme, setAccent],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

/** Read and change the current theme. Needs <ThemeProvider> above it. */
export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}

/** Render children in a different theme than the page, e.g. for previews. */
export function ThemeScope({ theme, className, style, ref, ...props }: ComponentProps<'div'> & { theme: ThemeId }) {
  const local = useRef<HTMLDivElement | null>(null)
  const first = useRef(true)

  // Swap every color inside at once when the theme changes, like applyTheme does for the page.
  useLayoutEffect(() => {
    const el = local.current
    if (first.current || !el) {
      first.current = false
      return
    }
    el.setAttribute('data-cui-theme-instant', '')
    void el.offsetHeight
    el.removeAttribute('data-cui-theme-instant')
  }, [theme])

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      local.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )

  return <div ref={setRef} data-cui-theme={theme} data-cui-mode={modeOf(theme)} className={cn('bg-cui-canvas text-cui-fg', className)} style={{ colorScheme: modeOf(theme), ...style }} {...props} />
}
