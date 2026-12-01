import { useCallback, useRef, useState, type KeyboardEvent } from 'react'

export interface RovingFocusOptions {
  count: number
  /** vertical: ↑↓ · horizontal: ←→ · grid: all four, rows of `columns` */
  orientation?: 'vertical' | 'horizontal' | 'grid'
  /** Grid columns. Pass a function to read it at key-press time (e.g. from a responsive CSS grid). */
  columns?: number | (() => number)
  /** Wrap from the last item to the first. Grids never wrap vertically. */
  loop?: boolean
  initialIndex?: number
  isDisabled?: (index: number) => boolean
  /** Called after the keyboard moves focus. */
  onMove?: (index: number) => void
}

/**
 * Roving tabindex: one Tab stop for the whole group, arrow keys move between items.
 *
 *   const roving = useRovingFocus({ count: items.length })
 *   <ul onKeyDown={roving.onKeyDown}>
 *     {items.map((item, i) => <li {...roving.getItemProps(i)} />)}
 */
export function useRovingFocus({
  count,
  orientation = 'vertical',
  columns = 1,
  loop = true,
  initialIndex = 0,
  isDisabled,
  onMove,
}: RovingFocusOptions) {
  const [active, setActive] = useState(initialIndex)
  const items = useRef<(HTMLElement | null)[]>([])

  const step = (from: number, delta: number) => {
    let i = from
    for (let n = 0; n < count; n++) {
      i += delta
      if (i < 0 || i >= count) {
        const isRowJump = orientation === 'grid' && Math.abs(delta) > 1
        if (!loop || isRowJump) return from
        i = (i + count) % count
      }
      if (!isDisabled?.(i)) return i
    }
    return from
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const cols = orientation === 'grid' ? Math.max(1, typeof columns === 'function' ? columns() : columns) : 1
    const deltas: Record<string, number> = {}
    if (orientation !== 'horizontal') Object.assign(deltas, { ArrowDown: cols, ArrowUp: -cols })
    if (orientation !== 'vertical') Object.assign(deltas, { ArrowRight: 1, ArrowLeft: -1 })

    let next: number | null = null
    if (e.key in deltas) next = step(active, deltas[e.key])
    else if (e.key === 'Home') next = step(-1, 1)
    else if (e.key === 'End') next = step(count, -1)
    if (next === null) return
    e.preventDefault()
    if (next !== active && next >= 0 && next < count) {
      setActive(next)
      items.current[next]?.focus()
      onMove?.(next)
    }
  }

  const getItemProps = (index: number) => ({
    ref: (el: HTMLElement | null) => {
      items.current[index] = el
    },
    tabIndex: index === active ? 0 : -1,
    onFocus: () => setActive(index),
  })

  const getItem = useCallback((index: number) => items.current[index] ?? null, [])

  return { active, setActive, onKeyDown, getItemProps, getItem }
}
