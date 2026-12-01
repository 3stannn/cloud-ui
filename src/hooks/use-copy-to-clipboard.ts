import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Copy text and get a `copied` flag that resets after a moment, for icon swaps.
 *
 *   const { copied, copy } = useCopyToClipboard()
 *   <button onClick={() => copy(code)}>{copied ? 'Copied' : 'Copy'}</button>
 */
export function useCopyToClipboard(resetAfter = 1600) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const copy = useCallback(
    async (text: string) => {
      let ok = true
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        // Fallback for insecure contexts and older browsers.
        const area = document.createElement('textarea')
        area.value = text
        area.style.cssText = 'position:fixed;opacity:0'
        document.body.appendChild(area)
        area.select()
        ok = document.execCommand('copy')
        area.remove()
      }
      setCopied(ok)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), resetAfter)
      return ok
    },
    [resetAfter],
  )

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return { copied, copy }
}
