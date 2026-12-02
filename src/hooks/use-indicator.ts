import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export interface IndicatorRect {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Measures the active child so a pill or underline can glide to it.
 * Mark children with `data-indicator-key={key}` and give the container `position: relative`.
 * `animate` turns true one frame after the first measurement, so the indicator
 * appears in place on load and only glides on later changes.
 *
 * Pass `look` (e.g. `${variant}-${size}`) and a change to it snaps instead of gliding: the
 * indicator's shape and colour swap at once, so its position and width must too. `snapping` is true
 * for those frames, to turn off other transitions that would lag behind (like text colour).
 *
 *   const { containerRef, rect, animate } = useIndicator<HTMLDivElement>(value, `${variant}-${size}`)
 */
export function useIndicator<T extends HTMLElement>(activeKey: string | null, look?: string) {
  const containerRef = useRef<T>(null)
  const [rect, setRect] = useState<IndicatorRect | null>(null)
  const [ready, setReady] = useState(false)

  // Set during render (not in an effect) so the first commit with the new look already has motion off.
  const [prevLook, setPrevLook] = useState(look)
  const [snap, setSnap] = useState(0) // > 0 while snapping; bumps on each switch so a quick second one restarts the frames
  if (prevLook !== look) {
    setPrevLook(look)
    setSnap((n) => n + 1)
  }
  useEffect(() => {
    if (!snap) return
    // Two frames: the first lets the resize observer re-measure, the second turns motion back on.
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setSnap(0))))
    return () => cancelAnimationFrame(id)
  }, [snap])

  const measure = useCallback(() => {
    const container = containerRef.current
    if (!container || activeKey === null) return setRect(null)
    const el = container.querySelector<HTMLElement>(`[data-indicator-key="${CSS.escape(activeKey)}"]`)
    if (!el) return setRect(null)
    setRect((prev) => {
      const next = { x: el.offsetLeft, y: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight }
      return prev && prev.x === next.x && prev.y === next.y && prev.width === next.width && prev.height === next.height ? prev : next
    })
  }, [activeKey])

  useLayoutEffect(measure, [measure])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver(measure)
    // Border box, so a padding change (which moves every child) also re-measures.
    ro.observe(container, { box: 'border-box' })
    container.querySelectorAll('[data-indicator-key]').forEach((el) => ro.observe(el))
    // Fonts change label widths after load.
    document.fonts?.ready.then(measure).catch(() => {})
    return () => ro.disconnect()
  }, [measure])

  useEffect(() => {
    if (!rect || ready) return
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [rect, ready])

  return { containerRef, rect, animate: ready && snap === 0, snapping: snap > 0 }
}
