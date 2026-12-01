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
 *   const { containerRef, rect, animate } = useIndicator<HTMLDivElement>(value)
 */
export function useIndicator<T extends HTMLElement>(activeKey: string | null) {
  const containerRef = useRef<T>(null)
  const [rect, setRect] = useState<IndicatorRect | null>(null)
  const [animate, setAnimate] = useState(false)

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
    ro.observe(container)
    container.querySelectorAll('[data-indicator-key]').forEach((el) => ro.observe(el))
    // Fonts change label widths after load.
    document.fonts?.ready.then(measure).catch(() => {})
    return () => ro.disconnect()
  }, [measure])

  useEffect(() => {
    if (!rect || animate) return
    const id = requestAnimationFrame(() => setAnimate(true))
    return () => cancelAnimationFrame(id)
  }, [rect, animate])

  return { containerRef, rect, animate }
}
