import { useCallback, useEffect, useId, useRef, type ReactNode, type RefObject } from 'react'
import { useClickOutside } from '@/hooks/use-click-outside'
import { useControllableState } from '@/hooks/use-controllable-state'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useRovingFocus } from '@/hooks/use-roving-focus'
import { cn } from '@/lib/cn'

// The bars sit against one edge and the panel opens toward the content, out of the side nearest the bars.
const sides = {
  right: { frame: 'right-full pr-2', origin: 'origin-right', hidden: 'translate-x-1' },
  left: { frame: 'left-full pl-2', origin: 'origin-left', hidden: '-translate-x-1' },
} as const

// Deeper headings get shorter bars and a deeper indent in the panel. 24px panel corner − 8px padding = 16px rows.
const levels = {
  1: { bar: 'w-4', indent: 'pl-3' },
  2: { bar: 'w-3', indent: 'pl-6' },
  3: { bar: 'w-2', indent: 'pl-8' },
} as const

export interface FloatingTocItem {
  /** The id of the heading it jumps to. */
  id: string
  label: ReactNode
  /** Nesting depth, 1 to 3. */
  level?: keyof typeof levels
}

export interface FloatingTocProps {
  items: FloatingTocItem[]
  /** Id of the section in view. Leave it out and the TOC follows the scroll by itself. */
  activeId?: string
  defaultActiveId?: string
  onActiveChange?: (id: string) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** hover: opens while the pointer rests on it. press: opens on click and stays until a click outside. */
  trigger?: 'hover' | 'press'
  /** The edge the bars sit against. The panel opens toward the other side. */
  side?: keyof typeof sides
  /** Milliseconds the pointer rests on the bars before the panel opens (hover only). */
  openDelay?: number
  /** Milliseconds after the pointer leaves before the panel closes (hover only). */
  closeDelay?: number
  /** The element that scrolls, if not the page. */
  scrollContainer?: RefObject<HTMLElement | null>
  /** How far below the top of the scroll area, in px, a heading counts as reached. Also where a jump lands it. */
  offset?: number
  /** Accessible name for the trigger and the list. */
  label?: string
  className?: string
}

/**
 * A slim column of bars, one per heading, that tracks where you are on the page.
 * Hover it (or press it) and the full list springs out beside it; pick a heading to glide there.
 * Arrow keys move through the list, Escape closes it and returns focus to the bars.
 */
export function FloatingToc({
  items,
  activeId: activeProp,
  defaultActiveId,
  onActiveChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  trigger = 'hover',
  side = 'right',
  openDelay = 100,
  closeDelay = 200,
  scrollContainer,
  offset = 96,
  label = 'On this page',
  className,
}: FloatingTocProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const [active, setActive] = useControllableState({ value: activeProp, defaultValue: defaultActiveId ?? items[0]?.id ?? '', onChange: onActiveChange })
  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false), open)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const timer = useRef(0)
  // Hover opens it for a mouse; a touch or a key has to press it.
  const pointer = useRef('')
  // While a jump glides to its heading, the scroll spy waits, so the bars don't flicker through every heading on the way.
  const jumping = useRef(false)
  const reduced = useReducedMotion()
  const id = useId()
  const s = sides[side]
  const activeIndex = Math.max(0, items.findIndex((item) => item.id === active))

  const roving = useRovingFocus({ count: items.length, initialIndex: activeIndex })

  const activeRef = useRef(active)
  activeRef.current = active
  const setActiveIfNew = useCallback(
    (next: string) => {
      if (next !== activeRef.current) setActive(next)
    },
    [setActive],
  )

  /** Where an element sits in the scroll area's own coordinates. */
  const geometry = useCallback(() => {
    const box = scrollContainer?.current
    if (!box) return { top: 0, scale: 1, scrollTop: window.scrollY, height: window.innerHeight, scrollHeight: document.documentElement.scrollHeight }
    const rect = box.getBoundingClientRect()
    // A CSS zoom on an ancestor makes rects and scroll offsets differ; this brings them back in step.
    const scale = box.offsetHeight ? rect.height / box.offsetHeight : 1
    return { top: rect.top, scale, scrollTop: box.scrollTop, height: box.clientHeight, scrollHeight: box.scrollHeight }
  }, [scrollContainer])

  // Scroll spy: the active heading is the last one that has passed `offset`, or the last one at the very bottom.
  useEffect(() => {
    if (activeProp !== undefined && !onActiveChange) return
    const target: HTMLElement | Window = scrollContainer?.current ?? window
    let frame = 0
    const update = () => {
      frame = 0
      if (jumping.current) return
      const g = geometry()
      let current: string | undefined = items[0]?.id
      if (g.scrollTop + g.height >= g.scrollHeight - 2) current = items.at(-1)?.id
      else
        for (const item of items) {
          const el = document.getElementById(item.id)
          if (!el) continue
          if ((el.getBoundingClientRect().top - g.top) / g.scale <= offset) current = item.id
          else break
        }
      if (current) setActiveIfNew(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    target.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      target.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [items, offset, scrollContainer, geometry, setActiveIfNew, activeProp, onActiveChange])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const jump = (item: FloatingTocItem) => {
    setActiveIfNew(item.id)
    const el = document.getElementById(item.id)
    if (!el) return
    const g = geometry()
    const top = g.scrollTop + (el.getBoundingClientRect().top - g.top) / g.scale - offset + 1
    const target: HTMLElement | Window = scrollContainer?.current ?? window
    jumping.current = true
    const done = () => {
      jumping.current = false
      window.clearTimeout(fallback)
      target.removeEventListener('scrollend', done)
    }
    // scrollend never fires when there's nothing to scroll; the timeout lets the spy back in either way.
    const fallback = window.setTimeout(done, 1000)
    target.addEventListener('scrollend', done)
    target.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' })
  }

  const show = (wait: number) => {
    window.clearTimeout(timer.current)
    if (wait === 0) setOpen(true)
    else timer.current = window.setTimeout(() => setOpen(true), wait)
  }
  const hide = (wait: number) => {
    window.clearTimeout(timer.current)
    if (wait === 0) setOpen(false)
    else timer.current = window.setTimeout(() => setOpen(false), wait)
  }
  const close = (refocus: boolean) => {
    hide(0)
    if (refocus) triggerRef.current?.focus()
  }

  const hover = trigger === 'hover'

  return (
    <div
      ref={ref}
      className={cn('relative inline-flex', className)}
      onPointerEnter={(e) => hover && e.pointerType === 'mouse' && show(openDelay)}
      onPointerLeave={(e) => hover && e.pointerType === 'mouse' && hide(closeDelay)}
      onBlur={(e) => {
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) hide(0)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation()
          close(true)
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onPointerDown={(e) => {
          pointer.current = e.pointerType
        }}
        onClick={(e) => {
          const keyboard = e.detail === 0
          // With a mouse on hover, the panel is already out; a click keeps it there rather than closing it.
          const next = hover && !keyboard && pointer.current === 'mouse' ? true : !open
          if (next) show(0)
          else hide(0)
          // Opened from the keyboard: land on the current heading.
          if (next && keyboard) {
            roving.setActive(activeIndex)
            requestAnimationFrame(() => roving.getItem(activeIndex)?.focus({ preventScroll: true }))
          }
        }}
        className={cn(
          'group/toc flex flex-col items-start gap-2 rounded-lg p-2 outline-none transition-colors',
          'focus-visible:ring-2 focus-visible:ring-cui-accent',
        )}
      >
        {items.map((item) => {
          const isActive = item.id === active
          return (
            <span
              key={item.id}
              aria-hidden="true"
              className={cn(
                'h-0.5 rounded-full transition-[width,background-color] duration-300 ease-cui-glide',
                isActive ? 'w-6 bg-cui-fg' : cn(levels[item.level ?? 1].bar, 'bg-cui-line-strong group-hover/toc:bg-cui-muted'),
              )}
            />
          )
        })}
      </button>

      {/* The frame spans the bars' height and centers the panel on them. Its padding bridges the gap,
          so the pointer can cross from the bars to the panel without it closing. */}
      <div data-open={open || undefined} className={cn('pointer-events-none absolute inset-y-0 z-50 flex items-center data-open:pointer-events-auto', s.frame)}>
        <nav
          id={id}
          aria-label={label}
          inert={!open}
          data-open={open || undefined}
          className={cn(
            'w-max max-w-64 shrink-0 rounded-cui-card bg-cui-raised p-2 ring-1 ring-cui-line',
            'shadow-[0_1px_4px_rgb(var(--cui-shadow-rgb)/0.05),0_16px_48px_-16px_rgb(var(--cui-shadow-rgb)/0.24)]',
            'scale-[0.96] opacity-0 transition-[opacity,scale,translate] duration-150 ease-cui-glide',
            'data-open:scale-100 data-open:opacity-100 data-open:duration-300 data-open:ease-cui-spring',
            s.origin,
            !open && s.hidden,
          )}
        >
          <ul className="flex flex-col" onKeyDown={roving.onKeyDown}>
            {items.map((item, i) => {
              const isActive = item.id === active
              return (
                <li key={item.id}>
                  <a
                    {...roving.getItemProps(i)}
                    onPointerDown={(e) => {
                      pointer.current = e.pointerType
                    }}
                    href={`#${item.id}`}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={(e) => {
                      e.preventDefault()
                      jump(item)
                      // Hovering with a mouse, the panel stays out for the next pick; otherwise it closes.
                      const keyboard = e.detail === 0
                      if (keyboard || !hover || pointer.current !== 'mouse') close(keyboard)
                    }}
                    className={cn(
                      'block truncate rounded-2xl py-2 pr-3 text-[14px] leading-4 outline-none transition-colors',
                      'focus-visible:ring-2 focus-visible:ring-cui-accent',
                      levels[item.level ?? 1].indent,
                      isActive ? 'font-medium text-cui-fg' : 'text-cui-muted hover:bg-cui-fill hover:text-cui-fg',
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </div>
  )
}
