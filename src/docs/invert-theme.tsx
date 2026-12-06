// Demos that show their component in the opposite mode to what's around them: dark on a light page or stage,
// light on a dark one. Docs only, not part of what gets copied.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ThemeScope, useTheme } from '@/hooks/use-theme'

/** Light or dark, from the nearest theme around `ref` (the demo's Light/Dark switch), falling back to the page's. */
export function useSurroundingMode(ref: RefObject<HTMLElement | null>) {
  const { mode: pageMode } = useTheme()
  const [mode, setMode] = useState(pageMode)
  useEffect(() => {
    const scope = ref.current?.parentElement?.closest('[data-cui-mode]')
    const read = () => setMode((scope?.getAttribute('data-cui-mode') as typeof pageMode | null) ?? pageMode)
    read()
    if (!scope) return
    const mo = new MutationObserver(read)
    mo.observe(scope, { attributes: true, attributeFilter: ['data-cui-mode'] })
    return () => mo.disconnect()
  }, [ref, pageMode])
  return mode
}

/** Renders children in the opposite mode to what's around them, on a transparent ground. */
export function InvertTheme({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const around = useSurroundingMode(ref)
  return (
    <ThemeScope ref={ref} theme={around === 'light' ? 'dark' : 'light'} className="bg-transparent">
      {children}
    </ThemeScope>
  )
}
