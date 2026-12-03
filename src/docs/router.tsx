// A tiny path router for the docs pages. Any same-origin <a href> to another page is
// handled here, so plain links (nav, hero, footer) work without a special component.
// In-page #anchors keep working as usual, also across pages ("/#components" from a component page).
import { useEffect, useState, type ComponentProps } from 'react'

export function usePath() {
  const [path, setPath] = useState(() => window.location.pathname)
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname)
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a')
      if (!a || !a.href || a.target || a.hasAttribute('download')) return
      const url = new URL(a.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname === window.location.pathname) {
        // Same page: anchors scroll natively; a bare link to this page goes back to the top.
        if (!url.hash && !a.getAttribute('href')?.startsWith('#')) {
          e.preventDefault()
          window.scrollTo({ top: 0 })
        }
        return
      }
      e.preventDefault()
      navigate(url.pathname + url.hash)
    }
    window.addEventListener('popstate', onPop)
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('popstate', onPop)
      document.removeEventListener('click', onClick)
    }
  }, [])
  return path
}

export function navigate(to: string) {
  const url = new URL(to, window.location.href)
  if (window.location.pathname === url.pathname && window.location.hash === url.hash) return
  window.history.pushState(null, '', url.pathname + url.hash)
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo({ top: 0, behavior: 'instant' })
}

/** Land on the URL's #anchor once a page has rendered (the browser tries before React has drawn it). */
export function scrollToHash() {
  const id = decodeURIComponent(window.location.hash.slice(1))
  if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
}

export function Link({ to, onClick, ...props }: Omit<ComponentProps<'a'>, 'href'> & { to: string }) {
  return (
    <a
      href={to}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        navigate(to)
      }}
      {...props}
    />
  )
}
