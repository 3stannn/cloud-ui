import { useEffect, useRef } from 'react'

/**
 * Call `handler` when a pointer goes down outside the returned ref's element.
 *
 *   const ref = useClickOutside<HTMLDivElement>(() => setOpen(false), open)
 *   <div ref={ref}>…</div>
 */
export function useClickOutside<T extends HTMLElement>(handler: (event: PointerEvent) => void, enabled = true) {
  const ref = useRef<T>(null)
  const handlerRef = useRef(handler)
  useEffect(() => {
    handlerRef.current = handler
  })

  useEffect(() => {
    if (!enabled) return
    const onDown = (e: PointerEvent) => {
      const el = ref.current
      if (el && !el.contains(e.target as Node)) handlerRef.current(e)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [enabled])

  return ref
}
