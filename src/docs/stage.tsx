// The frame every live demo sits in (component cards and the preview on a component's page).
// Docs site only.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface StageProps {
  children: ReactNode
  /**
   * Also shrink to fit the height. Use for fixed-size frames like cards; leave off where the
   * frame can grow taller instead (the page preview), so demos are only ever scaled for width.
   */
  fitHeight?: boolean
  /** Padding and size go here. The padding is the whitespace the demo always keeps from the edges. */
  className?: string
  style?: CSSProperties
}

/**
 * Centers a demo at its natural size, with the frame's padding kept clear on every side.
 * A demo too big for that space is scaled down as a whole, rather than squeezed, cut off
 * or run to the edges, so every component reads at the same distance from its frame.
 */
export function Stage({ children, fitHeight = false, className, style }: StageProps) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  // A fixed-width demo can stick out of the wrapper on the right; `shift` re-centers it.
  const [fit, setFit] = useState({ scale: 1, shift: 0 })

  useLayoutEffect(() => {
    const o = outer.current
    const i = inner.current
    if (!o || !i) return
    const measure = () => {
      const cs = getComputedStyle(o)
      const width = o.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      const height = o.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
      // The demo's real footprint: the wrapper, or a fixed-size child sticking out of it. Only
      // in-flow children count, so a closed menu or a toaster never shrinks the demo.
      // Offset sizes are layout sizes, before the zoom below, so measuring never loops.
      let w = i.offsetWidth
      let h = i.offsetHeight
      for (const child of Array.from(i.children) as HTMLElement[]) {
        const pos = getComputedStyle(child).position
        if (pos === 'absolute' || pos === 'fixed') continue
        w = Math.max(w, child.offsetLeft + child.offsetWidth)
        h = Math.max(h, child.offsetTop + child.offsetHeight)
      }
      let s = Math.min(1, width / w)
      if (fitHeight) s = Math.min(s, height / h)
      s = s > 0.99 ? 1 : Math.max(0.1, s)
      const shift = (w - i.offsetWidth) / 2
      // Zoomed text measures a hair differently, so tiny changes are ignored rather than chased.
      setFit((prev) => (Math.abs(prev.scale - s) < 0.002 && Math.abs(prev.shift - shift) < 0.5 ? prev : { scale: s, shift }))
    }
    const ro = new ResizeObserver(measure)
    ro.observe(o)
    ro.observe(i)
    for (const child of Array.from(i.children)) ro.observe(child)
    measure()
    return () => ro.disconnect()
    // Re-run when the demo re-renders: an option change can swap its children for new ones.
  }, [fitHeight, children])

  return (
    // Flex centering overflows evenly on both sides, so a demo wider than the frame stays centered
    // while it's scaled down to fit.
    <div ref={outer} className={cn('flex items-center justify-center', className)} style={style}>
      {/* At its natural width (a demo that should wrap sets its own width), then zoomed to fit. Zoom, not
          scale: the demo is laid out again at the smaller size, so text, borders and icons land on whole
          pixels and stay sharp, where a scale transform would blur them. The right margin re-centers a
          child sticking out, also in layout, since a fractional translate would blur it too. */}
      <div ref={inner} className="relative w-max shrink-0 font-sans font-normal" style={fit.scale === 1 && !fit.shift ? undefined : { zoom: fit.scale, marginRight: fit.shift * 2 }}>
        {children}
      </div>
    </div>
  )
}
