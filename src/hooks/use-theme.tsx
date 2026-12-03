import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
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

function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* ignore */
  }
}

const DARK_QUERY = '(prefers-color-scheme: dark)'

export function ThemeProvider({ children, defaultTheme = 'system' }: { children: ReactNode; defaultTheme?: ThemePreference }) {
  const [theme, setThemeState] = useState<ThemePreference>(() => {
    const saved = read(THEME_STORAGE_KEY)
    return saved === 'system' || isThemeId(saved) ? saved : defaultTheme
  })
  const [accent, setAccentState] = useState<string | null>(() => read(ACCENT_STORAGE_KEY))
  const [systemDark, setSystemDark] = useState(() => typeof window !== 'undefined' && window.matchMedia(DARK_QUERY).matches)

  useEffect(() => {
    const mq = window.matchMedia(DARK_QUERY)
    const onChange = () => setSystemDark(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const resolved: ThemeId = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useLayoutEffect(() => {
    applyTheme(resolved, accent)
  }, [resolved, accent])

  const setTheme = useCallback((next: ThemePreference, origin?: ThemeOrigin) => {
    write(THEME_STORAGE_KEY, next)
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!origin || !doc.startViewTransition || reduce) {
      setThemeState(next)
      return
    }
    const root = document.documentElement
    root.setAttribute('data-cui-theme-switching', '')
    const transition = doc.startViewTransition(() => flushSync(() => setThemeState(next)))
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

  const setAccent = useCallback((hex: string | null) => {
    write(ACCENT_STORAGE_KEY, hex)
    setAccentState(hex)
  }, [])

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
