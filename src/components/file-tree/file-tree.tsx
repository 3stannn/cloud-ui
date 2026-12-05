import { useEffect, useMemo, useRef, useState, type ComponentProps, type DragEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

/**
 * One entry in the tree. A node with `children` (even an empty array) is a folder; one without is a file.
 */
export interface FileTreeNode {
  /** Unique across the whole tree. Used in `expanded` and `selected`. */
  id: string
  /** The label, also used for type-to-find. */
  name: string
  children?: FileTreeNode[]
  /** Drawn before the name, e.g. a file-type icon. */
  icon?: ReactNode
  /** Can't be selected or opened, and the keyboard skips it. */
  disabled?: boolean
}

// Rows follow the control heights (24 / 32 / 48). Each level steps in by `indent`, which is also
// the chevron's slot, so a guide line drops from the middle of its folder's chevron.
const sizes = {
  sm: { row: 'h-6 text-[12px] rounded-sm', indent: 12, pad: 4, gap: 'gap-1', icon: 12 },
  md: { row: 'h-8 text-[14px] rounded-lg', indent: 16, pad: 8, gap: 'gap-2', icon: 16 },
  lg: { row: 'h-12 text-[16px] rounded-xl', indent: 24, pad: 12, gap: 'gap-2', icon: 16 },
} as const

type Size = keyof typeof sizes

export type FileTreeSelectionMode = 'none' | 'single' | 'multiple'

interface Visible {
  node: FileTreeNode
  depth: number
  parent: string | null
}

const isFolder = (node: FileTreeNode) => node.children !== undefined

/** The rows a person can see right now, top to bottom. */
function flatten(items: FileTreeNode[], expanded: Set<string>, depth = 0, parent: string | null = null, out: Visible[] = []) {
  for (const node of items) {
    out.push({ node, depth, parent })
    if (node.children && expanded.has(node.id)) flatten(node.children, expanded, depth + 1, node.id, out)
  }
  return out
}

/** Every node's parent, so a hidden row can hand focus to the folder that hid it. */
function parents(items: FileTreeNode[], parent: string | null = null, out = new Map<string, string | null>()) {
  for (const node of items) {
    out.set(node.id, parent)
    if (node.children) parents(node.children, node.id, out)
  }
  return out
}

/** Where dropped rows land: before or after `target` among its siblings, or inside it at the end. */
export type FileTreeDropPosition = 'before' | 'after' | 'inside'

export interface FileTreeMove {
  /** The rows being moved, top to bottom. A folder brings everything in it. */
  ids: string[]
  target: string
  position: FileTreeDropPosition
}

/**
 * Returns a copy of `items` with the moved rows taken out and put back at the drop spot.
 * Pair it with `onMove` to keep the tree in your own state:
 *
 *   onMove={(move) => setFiles((files) => moveNodes(files, move))}
 */
export function moveNodes(items: FileTreeNode[], { ids, target, position }: FileTreeMove): FileTreeNode[] {
  const moving = new Set(ids)
  const taken: FileTreeNode[] = []
  const strip = (nodes: FileTreeNode[]): FileTreeNode[] =>
    nodes.flatMap((n) => {
      if (moving.has(n.id)) {
        taken.push(n)
        return []
      }
      return [n.children ? { ...n, children: strip(n.children) } : n]
    })
  const insert = (nodes: FileTreeNode[]): FileTreeNode[] =>
    nodes.flatMap((n) => {
      if (n.id === target) {
        if (position === 'before') return [...taken, n]
        if (position === 'after') return [n, ...taken]
        return [{ ...n, children: [...(n.children ?? []), ...taken] }]
      }
      return [n.children ? { ...n, children: insert(n.children) } : n]
    })
  const rest = strip(items)
  return taken.length ? insert(rest) : items
}

/** How long a dragged row hovers over a closed folder before it opens. */
const SPRING_OPEN = 600

export interface FileTreeProps extends Omit<ComponentProps<'ul'>, 'children' | 'onSelect'> {
  items: FileTreeNode[]
  /** Ids of the open folders. */
  expanded?: string[]
  defaultExpanded?: string[]
  onExpandedChange?: (expanded: string[]) => void
  /** single (default): one row at a time. multiple: Ctrl/⌘-click toggles, Shift-click selects a range. */
  selectionMode?: FileTreeSelectionMode
  selected?: string[]
  defaultSelected?: string[]
  onSelectedChange?: (selected: string[]) => void
  /** A file was opened: clicked, or Enter pressed on it. */
  onAction?: (node: FileTreeNode) => void
  size?: Size
  /** Hairlines that join each folder to its contents. On by default. */
  guides?: boolean
  /**
   * Turns on drag and drop. Called when rows are dropped somewhere new; the tree doesn't move
   * anything itself, so update `items` here (moveNodes does it for you). Dragging a selected row
   * brings the whole selection.
   */
  onMove?: (move: FileTreeMove) => void
}

/**
 * A folder tree. Folders slide open to their natural height and the chevron turns with a spring.
 * Arrow keys move like a file explorer: ↑↓ between rows, → opens or steps in, ← closes or steps out,
 * Home and End jump, and typing a letter finds the next row that starts with it.
 *
 *   <FileTree items={files} defaultExpanded={['src']} onAction={(file) => open(file.id)} />
 */
export function FileTree({
  items,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  selectionMode = 'single',
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  onAction,
  size = 'md',
  guides = true,
  onMove,
  className,
  onKeyDown,
  ...props
}: FileTreeProps) {
  const [expanded, setExpanded] = useControllableState({ value: expandedProp, defaultValue: defaultExpanded, onChange: onExpandedChange })
  const [selected, setSelected] = useControllableState({ value: selectedProp, defaultValue: defaultSelected, onChange: onSelectedChange })
  const [focused, setFocused] = useState<string | null>(null)
  // Where a Shift range starts: the last row picked, or the last one selected to begin with.
  const anchor = useRef<string | null>(selected.at(-1) ?? null)
  const rows = useRef(new Map<string, HTMLLIElement>())
  const search = useRef({ text: '', at: 0 })

  const open = useMemo(() => new Set(expanded), [expanded])
  const picked = useMemo(() => new Set(selected), [selected])
  const visible = useMemo(() => flatten(items, open), [items, open])
  const parentOf = useMemo(() => parents(items), [items])
  const index = useMemo(() => new Map(visible.map((v, i) => [v.node.id, i])), [visible])

  // The one row Tab lands on: the focused row, or the open folder above it if a fold hid it.
  let tabStop = focused
  while (tabStop && !index.has(tabStop)) tabStop = parentOf.get(tabStop) ?? null
  tabStop ??= visible.find((v) => !v.node.disabled)?.node.id ?? null

  const focusRow = (id: string) => {
    setFocused(id)
    rows.current.get(id)?.focus()
  }

  const setOpen = (id: string, next: boolean) => {
    if (open.has(id) === next) return
    setExpanded(next ? [...expanded, id] : expanded.filter((e) => e !== id))
  }

  const range = (from: string, to: string) => {
    const a = index.get(from) ?? 0
    const b = index.get(to) ?? 0
    return visible
      .slice(Math.min(a, b), Math.max(a, b) + 1)
      .filter((v) => !v.node.disabled)
      .map((v) => v.node.id)
  }

  const select = (id: string, how: 'replace' | 'toggle' | 'range') => {
    if (selectionMode === 'none') return
    if (selectionMode === 'single' || how === 'replace') {
      setSelected([id])
      anchor.current = id
    } else if (how === 'toggle') {
      setSelected(picked.has(id) ? selected.filter((s) => s !== id) : [...selected, id])
      anchor.current = id
    } else {
      setSelected(range(anchor.current ?? id, id))
    }
  }

  const onRowClick = (e: MouseEvent, node: FileTreeNode) => {
    if (node.disabled) return
    const multi = selectionMode === 'multiple'
    if (multi && e.shiftKey) return select(node.id, 'range')
    if (multi && (e.metaKey || e.ctrlKey)) return select(node.id, 'toggle')
    select(node.id, 'replace')
    if (isFolder(node)) setOpen(node.id, !open.has(node.id))
    else onAction?.(node)
  }

  /* ───────── Drag and drop ───────── */

  const [dragging, setDragging] = useState<string[] | null>(null)
  const [drop, setDrop] = useState<{ id: string; position: FileTreeDropPosition } | null>(null)
  const springTimer = useRef<{ id: string; timer: number } | null>(null)
  // The timer that opens a folder fires later, so it reads the latest open folders from here.
  const latestOpen = useRef({ expanded, setExpanded })
  latestOpen.current = { expanded, setExpanded }

  const stopSpring = () => {
    if (springTimer.current) window.clearTimeout(springTimer.current.timer)
    springTimer.current = null
  }
  useEffect(() => stopSpring, [])

  const endDrag = () => {
    stopSpring()
    setDragging(null)
    setDrop(null)
  }

  /** True if `id` is one of `ids` or sits somewhere inside one of them. */
  const within = (id: string | null, ids: Set<string>) => {
    for (let at = id; at; at = parentOf.get(at) ?? null) if (ids.has(at)) return true
    return false
  }

  const onDragStart = (e: DragEvent, node: FileTreeNode) => {
    // Dragging a selected row brings the selection, minus rows already inside another selected folder.
    const group = picked.has(node.id) ? new Set(selected) : new Set([node.id])
    const ids = visible.map((v) => v.node.id).filter((id) => group.has(id) && !within(parentOf.get(id) ?? null, group))
    if (!ids.includes(node.id)) ids.push(node.id)
    setDragging(ids)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', ids.join('\n'))
  }

  const onDragOver = (e: DragEvent, node: FileTreeNode) => {
    if (!dragging || node.disabled || within(node.id, new Set(dragging))) {
      setDrop(null)
      return
    }
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'

    // Files split in half. Folders keep their top and bottom quarters for before and after,
    // and the middle drops inside. Below an open folder's row is its first child, so drop there.
    const box = e.currentTarget.getBoundingClientRect()
    const y = (e.clientY - box.top) / box.height
    let next: { id: string; position: FileTreeDropPosition }
    if (!isFolder(node)) next = { id: node.id, position: y < 0.5 ? 'before' : 'after' }
    else if (y < 0.25) next = { id: node.id, position: 'before' }
    else if (y <= 0.75) next = { id: node.id, position: 'inside' }
    else if (open.has(node.id) && node.children?.length) next = { id: node.children[0].id, position: 'before' }
    else next = { id: node.id, position: 'after' }
    if (next.id !== node.id && within(next.id, new Set(dragging))) next = { id: node.id, position: 'inside' }

    if (drop?.id !== next.id || drop.position !== next.position) setDrop(next)

    // Hovering inside a closed folder opens it after a moment, so you can drop deeper.
    if (next.position === 'inside' && isFolder(node) && !open.has(node.id)) {
      if (springTimer.current?.id !== node.id) {
        stopSpring()
        const timer = window.setTimeout(() => {
          const { expanded, setExpanded } = latestOpen.current
          if (!expanded.includes(node.id)) setExpanded([...expanded, node.id])
          springTimer.current = null
        }, SPRING_OPEN)
        springTimer.current = { id: node.id, timer }
      }
    } else stopSpring()
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    if (dragging && drop) {
      onMove?.({ ids: dragging, target: drop.id, position: drop.position })
      if (drop.position === 'inside') setOpen(drop.id, true)
    }
    endDrag()
  }

  /** Next row from `from` in `step` direction that isn't disabled. */
  const move = (from: number, step: 1 | -1) => {
    for (let i = from + step; i >= 0 && i < visible.length; i += step) if (!visible[i].node.disabled) return visible[i].node.id
    return null
  }

  const onTreeKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || !tabStop) return
    const i = index.get(tabStop) ?? 0
    const { node, parent } = visible[i]
    const multi = selectionMode === 'multiple'
    let target: string | null = null

    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        target = move(i, e.key === 'ArrowDown' ? 1 : -1)
        if (target && multi && e.shiftKey) select(target, 'range')
        break
      case 'Home':
        target = move(-1, 1)
        break
      case 'End':
        target = move(visible.length, -1)
        break
      case 'ArrowRight':
        if (!isFolder(node)) break
        if (!open.has(node.id)) setOpen(node.id, true)
        else target = node.children?.find((c) => !c.disabled)?.id ?? null
        break
      case 'ArrowLeft':
        if (isFolder(node) && open.has(node.id)) setOpen(node.id, false)
        else target = parent
        break
      case 'Enter':
        if (node.disabled) break
        select(node.id, 'replace')
        if (isFolder(node)) setOpen(node.id, !open.has(node.id))
        else onAction?.(node)
        break
      case ' ':
        if (!node.disabled) select(node.id, multi ? 'toggle' : 'replace')
        break
      case 'a':
        if (!(multi && (e.metaKey || e.ctrlKey))) return typeahead(e, i)
        setSelected(visible.filter((v) => !v.node.disabled).map((v) => v.node.id))
        break
      default:
        return typeahead(e, i)
    }
    e.preventDefault()
    if (target) {
      if (!multi || !e.shiftKey) anchor.current = target
      focusRow(target)
    }
  }

  // Letters build up a search for half a second; each search starts from the row after the current one.
  const typeahead = (e: KeyboardEvent, i: number) => {
    if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return
    const now = e.timeStamp
    const s = search.current
    const repeat = now - s.at < 500
    s.text = repeat ? s.text + e.key.toLowerCase() : e.key.toLowerCase()
    s.at = now
    const start = repeat && s.text.length > 1 ? i : i + 1
    for (let n = 0; n < visible.length; n++) {
      const v = visible[(start + n) % visible.length]
      if (!v.node.disabled && v.node.name.toLowerCase().startsWith(s.text)) {
        e.preventDefault()
        focusRow(v.node.id)
        return
      }
    }
  }

  const s = sizes[size]

  const renderNodes = (nodes: FileTreeNode[], depth: number): ReactNode =>
    nodes.map((node) => {
      const folder = isFolder(node)
      const isOpen = folder && open.has(node.id)
      const isSelected = picked.has(node.id)
      const isDragged = dragging?.includes(node.id)
      const dropHere = drop?.id === node.id ? drop.position : undefined
      return (
        <li
          key={node.id}
          ref={(el) => {
            if (el) rows.current.set(node.id, el)
            else rows.current.delete(node.id)
          }}
          role="treeitem"
          aria-level={depth + 1}
          aria-expanded={folder ? isOpen : undefined}
          aria-selected={selectionMode === 'none' ? undefined : isSelected}
          aria-disabled={node.disabled || undefined}
          tabIndex={node.id === tabStop ? 0 : -1}
          onFocus={(e) => {
            if (e.target === e.currentTarget) setFocused(node.id)
          }}
          className="outline-none [&:focus-visible>[data-row]]:outline-2 [&:focus-visible>[data-row]]:-outline-offset-2 [&:focus-visible>[data-row]]:outline-cui-accent"
        >
          <div
            data-row=""
            data-selected={isSelected || undefined}
            data-disabled={node.disabled || undefined}
            data-dragging={isDragged || undefined}
            data-drop={dropHere === 'inside' || undefined}
            onClick={(e) => onRowClick(e, node)}
            draggable={!!onMove && !node.disabled}
            onDragStart={onMove && ((e) => onDragStart(e, node))}
            onDragOver={onMove && ((e) => onDragOver(e, node))}
            onDrop={onMove && onDrop}
            onDragEnd={onMove && endDrag}
            style={{ paddingInlineStart: depth * s.indent + s.pad, paddingInlineEnd: s.pad }}
            className={cn(
              'relative flex cursor-pointer select-none items-center text-cui-fg-2 transition-[background-color,color,opacity] duration-150',
              'data-dragging:opacity-50 data-drop:bg-cui-fill-hover data-drop:text-cui-fg data-drop:inset-ring data-drop:inset-ring-cui-line-strong',
              'hover:bg-cui-fill hover:text-cui-fg data-selected:bg-cui-fill-hover data-selected:font-medium data-selected:text-cui-fg',
              'data-disabled:cursor-not-allowed data-disabled:opacity-50 data-disabled:hover:bg-transparent data-disabled:hover:text-cui-fg-2',
              s.row,
              s.gap,
            )}
          >
            <span aria-hidden="true" className="flex shrink-0 items-center justify-center text-cui-muted" style={{ width: s.indent }}>
              {folder && (
                <svg
                  viewBox="0 0 24 24"
                  width={s.icon}
                  height={s.icon}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={cn('transition-[rotate] duration-300 ease-cui-spring motion-reduce:transition-none', isOpen && 'rotate-90')}
                >
                  <path d="m9 6 6 6-6 6" />
                </svg>
              )}
            </span>
            {node.icon && (
              <span aria-hidden="true" className="flex shrink-0 text-cui-muted">
                {node.icon}
              </span>
            )}
            <span className="min-w-0 truncate">{node.name}</span>
            {(dropHere === 'before' || dropHere === 'after') && (
              // The drop line starts where the name does, so its indent shows which level it lands on.
              <span
                aria-hidden="true"
                className={cn('pointer-events-none absolute end-0 h-0.5 rounded-full bg-cui-fg', dropHere === 'before' ? 'top-0' : 'bottom-0')}
                style={{ insetInlineStart: depth * s.indent + s.pad + s.indent }}
              />
            )}
          </div>

          {folder && (
            // Rows animate 0fr → 1fr, so the folder opens to its natural height without measuring.
            <div
              inert={!isOpen}
              className={cn(
                'grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-200 ease-cui-glide motion-reduce:transition-none',
                isOpen && 'grid-rows-[1fr] opacity-100 duration-300',
              )}
            >
              <ul role="group" className="relative m-0 min-h-0 list-none overflow-hidden p-0">
                {guides && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 w-px bg-cui-line-strong"
                    style={{ insetInlineStart: depth * s.indent + s.pad + s.indent / 2 }}
                  />
                )}
                {renderNodes(node.children ?? [], depth + 1)}
              </ul>
            </div>
          )}
        </li>
      )
    })

  return (
    <ul
      role="tree"
      aria-multiselectable={selectionMode === 'multiple' || undefined}
      onKeyDown={onTreeKeyDown}
      onDragLeave={(e) => {
        // Leaving the tree altogether clears the drop spot; moving between rows doesn't.
        if (dragging && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
          stopSpring()
          setDrop(null)
        }
      }}
      className={cn('m-0 flex w-full list-none flex-col p-0', className)}
      {...props}
    >
      {renderNodes(items, 0)}
    </ul>
  )
}
