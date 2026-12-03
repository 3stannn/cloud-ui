// Docs-site only: one tooltip for the whole site. Not part of the copyable library.
// Any element with data-tooltip="..." gets it: after a beat on mouse hover, at once on keyboard focus,
// and at once again while you move between triggers. It looks and times like the library's Tooltip,
// but it renders on <body>, so scroll boxes never clip it, and it flips and slides to stay on screen.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/cn'

const DELAY = 400
const WARM_MS = 400
const GAP = 8
const EDGE = 8

type Side = 'top' | 'bottom'

const triggerOf = (node: EventTarget | null) => (node instanceof Element ? node.closest<HTMLElement>('[data-tooltip]') : null)

export function TooltipLayer() {
  const id = useId()
  const ref = useRef<HTMLSpanElement>(null)
  const [tip, setTip] = useState<{ el: HTMLElement | null; text: string; open: boolean }>({ el: null, text: '', open: false })
  const [pos, setPos] = useState<{ x: number; y: number; side: Side; origin: number; style?: CSSProperties }>({ x: 0, y: 0, side: 'top', origin: 0 })

  // Above its trigger, or below when there's no room; slid sideways to stay 8px inside the window.
  const place = useCallback(() => {
    const el = tip.el
    const node = ref.current
    if (!el || !node) return
    const r = el.getBoundingClientRect()
    const vw = document.documentElement.clientWidth
    const vh = document.documentElement.clientHeight
    const w = node.offsetWidth
    const h = node.offsetHeight
    const side: Side = r.top - GAP - h < EDGE && r.bottom + GAP + h <= vh - EDGE ? 'bottom' : 'top'
    const center = r.left + r.width / 2
    const x = Math.min(Math.max(center - w / 2, EDGE), vw - EDGE - w)
    // Inverted colors of wherever the trigger sits, so it reads right on a dark preview too.
    const cs = getComputedStyle(el)
    const style = { '--cui-primary': cs.getPropertyValue('--cui-primary'), '--cui-on-primary': cs.getPropertyValue('--cui-on-primary') } as CSSProperties
    setPos({ x, y: side === 'top' ? r.top - GAP - h : r.bottom + GAP, side, origin: center - x, style })
  }, [tip.el])

  useLayoutEffect(() => {
    if (tip.open) place()
  }, [tip.open, tip.text, place])

  // Follow the trigger while the page or a scroll box moves under it.
  useEffect(() => {
    if (!tip.open) return
    let frame = 0
    const onMove = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(place)
    }
    window.addEventListener('scroll', onMove, { capture: true, passive: true })
    window.addEventListener('resize', onMove)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onMove, { capture: true })
      window.removeEventListener('resize', onMove)
    }
  }, [tip.open, place])

  // While it shows: describe the trigger (unless it only repeats its label), and keep up if its text changes.
  useEffect(() => {
    const el = tip.el
    if (!el || !tip.open) return
    const prev = el.getAttribute('aria-describedby')
    if (tip.text !== el.getAttribute('aria-label')) el.setAttribute('aria-describedby', prev ? `${prev} ${id}` : id)
    const observer = new MutationObserver(() => setTip((t) => (t.el === el ? { ...t, text: el.dataset.tooltip ?? '', open: !!el.dataset.tooltip } : t)))
    observer.observe(el, { attributeFilter: ['data-tooltip'] })
    return () => {
      observer.disconnect()
      if (prev === null) el.removeAttribute('aria-describedby')
      else el.setAttribute('aria-describedby', prev)
    }
  }, [tip.el, tip.open, tip.text, id])

  useEffect(() => {
    let timer = 0
    let current: HTMLElement | null = null
    let open = false
    let lastClosed = 0

    const show = (el: HTMLElement, wait: number) => {
      if (el === current && (open || wait > 0)) return
      window.clearTimeout(timer)
      current = el
      const reveal = () => {
        if (!el.dataset.tooltip) return
        open = true
        setTip({ el, text: el.dataset.tooltip, open: true })
      }
      // Once one has shown, the next shows at once instead of waiting again.
      if (wait === 0 || Date.now() - lastClosed < WARM_MS) reveal()
      else timer = window.setTimeout(reveal, wait)
    }
    const hide = () => {
      window.clearTimeout(timer)
      current = null
      if (!open) return
      open = false
      lastClosed = Date.now()
      setTip((t) => ({ ...t, open: false }))
    }

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const el = triggerOf(e.target)
      if (el && el !== current) show(el, DELAY)
    }
    const onOut = (e: PointerEvent) => {
      if (!current || !current.contains(e.target as Node) || current.contains(e.relatedTarget as Node | null)) return
      hide()
    }
    const onFocusIn = (e: FocusEvent) => {
      const el = triggerOf(e.target)
      if (el && (e.target as Element).matches(':focus-visible')) show(el, 0)
    }
    const onFocusOut = (e: FocusEvent) => {
      if (current?.contains(e.target as Node)) hide()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide()
    }

    document.addEventListener('pointerover', onOver)
    document.addEventListener('pointerout', onOut)
    document.addEventListener('pointerdown', hide)
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('pointerover', onOver)
      document.removeEventListener('pointerout', onOut)
      document.removeEventListener('pointerdown', hide)
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  return createPortal(
    <span
      ref={ref}
      id={id}
      role="tooltip"
      aria-hidden={!tip.open || undefined}
      data-open={tip.open || undefined}
      style={{ left: pos.x, top: pos.y, transformOrigin: `${pos.origin}px ${pos.side === 'top' ? '100%' : '0'}`, ...pos.style }}
      className={cn(
        'pointer-events-none fixed z-200 w-max max-w-64 rounded-lg bg-cui-primary px-2 py-1 text-[12px] font-bold leading-4 text-cui-on-primary',
        'scale-[0.96] opacity-0 transition-[opacity,scale,translate] duration-150 ease-cui-glide',
        'data-open:scale-100 data-open:opacity-100 data-open:duration-200',
        !tip.open && (pos.side === 'top' ? 'translate-y-1' : '-translate-y-1'),
      )}
    >
      {tip.text}
    </span>,
    document.body,
  )
}
