// The site-wide cloud buddy. Home is the bottom-right corner, where it roams after the cursor; a page can
// offer a perch (BuddyPerch), and while one is active the buddy flies there, sits still and just watches.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CloudBuddy } from '@/components/cloud-buddy/cloud-buddy'
import { prefersReducedMotion } from '@/lib/motion'

const PerchContext = createContext<(el: HTMLElement | null) => void>(() => {})

export function BuddyProvider({ children }: { children: ReactNode }) {
  const [corner, setCorner] = useState<HTMLDivElement | null>(null)
  const [perch, setPerchEl] = useState<HTMLElement | null>(null)
  const flier = useRef<HTMLSpanElement>(null)
  const from = useRef<DOMRect | null>(null)

  // Note where the buddy is drawn right now (its body, which may have drifted after the cursor), so it can fly from there.
  const setPerch = useCallback((el: HTMLElement | null) => {
    from.current = flier.current?.querySelector('.cloud-buddy > span')?.getBoundingClientRect() ?? null
    setPerchEl(el)
  }, [])

  const target = perch ?? corner

  // The buddy remounts in its new spot; start it at the old one and glide it in.
  useLayoutEffect(() => {
    const start = from.current
    from.current = null
    const node = flier.current
    if (!start || !node || prefersReducedMotion()) return
    const end = node.getBoundingClientRect()
    // After a jump (a hash link) the old spot can be far off screen; set off from just past the nearest edge instead.
    const sx = Math.min(Math.max(start.left, -start.width), window.innerWidth)
    const sy = Math.min(Math.max(start.top, -start.height), window.innerHeight)
    const dx = sx - end.left
    const dy = sy - end.top
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return
    node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
      duration: 700,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    })
  }, [target])

  return (
    <PerchContext.Provider value={setPerch}>
      {children}
      {/* Home: the viewport is the area it roams. Never blocks clicks; skipped on touch screens, where there's no cursor to follow. */}
      <div ref={setCorner} aria-hidden="true" className="pointer-events-none fixed inset-0 z-60 flex items-end justify-end p-6 pointer-coarse:hidden" />
      {target &&
        createPortal(
          <span ref={flier} className="inline-flex">
            {/* Silent: it does its tricks on every page, and only the Cloud Buddy preview plays the sounds. */}
            <CloudBuddy size="sm" follow={perch ? 'eyes' : 'cursor'} sound={false} />
          </span>,
          target,
        )}
    </PerchContext.Provider>
  )
}

/** A spot the buddy flies to while `active`, and leaves when it turns off or the spot unmounts. */
export function BuddyPerch({ active, className }: { active: boolean; className?: string }) {
  const setPerch = useContext(PerchContext)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!active) return
    setPerch(ref.current)
    return () => setPerch(null)
  }, [active, setPerch])
  return <div ref={ref} aria-hidden="true" className={className} />
}
