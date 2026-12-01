// Every Lucide icon (lucide.dev, ISC license) as plain SVG paths, for the Icons page.
// Docs site only: loaded with that page, so the rest of the site doesn't carry the whole set.
import type { ComponentType, SVGProps } from 'react'
import { icons } from 'lucide-react'

type IconNode = [tag: string, attrs: Record<string, string>][]

export interface LucideIcon {
  /** Kebab-case name, e.g. 'alarm-clock'. */
  name: string
  node: IconNode
  Icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>
}

type Renderable = { render: (props: object, ref: null) => { props: { icon: { name: string; node: IconNode } } } }

// Each lucide-react icon renders its shared <Icon> with the icon's data; calling its render reads that data without drawing it.
export const lucideIcons: LucideIcon[] = Object.values(icons)
  .map((Icon) => {
    const { name, node } = (Icon as unknown as Renderable).render({}, null).props.icon
    return { name, node, Icon: Icon as LucideIcon['Icon'] }
  })
  .sort((a, b) => a.name.localeCompare(b.name))

const num = (v: string | undefined) => Number(v ?? 0)
const fmt = (n: number) => String(+n.toFixed(3))

/** An icon's shapes (circles, rects, lines and so on) as path strings, one per shape. */
export function toPaths(node: IconNode): string[] {
  return node.flatMap(([tag, a]) => {
    switch (tag) {
      case 'path':
        return [a.d]
      case 'circle':
      case 'ellipse': {
        const rx = num(a.rx ?? a.r)
        const ry = num(a.ry ?? a.r)
        const [cx, cy] = [num(a.cx), num(a.cy)]
        return [`M${fmt(cx - rx)} ${fmt(cy)}a${fmt(rx)} ${fmt(ry)} 0 1 0 ${fmt(2 * rx)} 0a${fmt(rx)} ${fmt(ry)} 0 1 0 ${fmt(-2 * rx)} 0Z`]
      }
      case 'rect': {
        const [x, y, w, h] = [num(a.x), num(a.y), num(a.width), num(a.height)]
        const r = Math.min(num(a.rx ?? a.ry), w / 2, h / 2)
        if (!r) return [`M${fmt(x)} ${fmt(y)}h${fmt(w)}v${fmt(h)}h${fmt(-w)}Z`]
        const arc = (dx: number, dy: number) => `a${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(dx)} ${fmt(dy)}`
        return [
          `M${fmt(x + r)} ${fmt(y)}h${fmt(w - 2 * r)}${arc(r, r)}v${fmt(h - 2 * r)}${arc(-r, r)}h${fmt(-(w - 2 * r))}${arc(-r, -r)}v${fmt(-(h - 2 * r))}${arc(r, -r)}Z`,
        ]
      }
      case 'line':
        return [`M${a.x1} ${a.y1}L${a.x2} ${a.y2}`]
      case 'polyline':
      case 'polygon': {
        const pts = (a.points ?? '').trim().split(/[\s,]+/).map(Number)
        const pairs = Array.from({ length: pts.length / 2 }, (_, i) => `${fmt(pts[2 * i])} ${fmt(pts[2 * i + 1])}`)
        return [`M${pairs.join('L')}${tag === 'polygon' ? 'Z' : ''}`]
      }
      default:
        return []
    }
  })
}

/* ───────── Soft shapes ───────── */

type Point = [number, number]

let probe: SVGPathElement | null = null
const outlines = new Map<string, { pts: Point[]; length: number; closed: boolean }>()

/** Points along a path, its length, and whether it closes. */
function outline(d: string) {
  let o = outlines.get(d)
  if (o) return o
  if (!probe) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none'
    probe = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    svg.appendChild(probe)
    document.body.appendChild(svg)
  }
  probe.setAttribute('d', d)
  const length = probe.getTotalLength()
  const pts = Array.from({ length: 49 }, (_, i): Point => {
    const p = probe!.getPointAtLength((length * i) / 48)
    return [p.x, p.y]
  })
  const [first, last] = [pts[0], pts[48]]
  const closed = (d.match(/[Mm]/g) ?? []).length === 1 && (/z\s*$/i.test(d) || (length > 0 && Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.1))
  o = { pts, length, closed }
  outlines.set(d, o)
  return o
}

function onOutline(line: Point[], [x, y]: Point, tolerance: number) {
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    const dx = bx - ax
    const dy = by - ay
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    if (Math.hypot(x - ax - t * dx, y - ay - t * dy) < tolerance) return true
  }
  return false
}

const named = new Map(lucideIcons.map((i) => [i.name, i]))

/** The icon this one is a version of, by dropping words from the end: bell-check → bell, circle-check-big → circle-check. */
function baseOf(name: string) {
  const words = name.split('-')
  for (let i = words.length - 1; i > 0; i--) {
    const base = named.get(words.slice(0, i).join('-'))
    if (base) return base
  }
  return undefined
}

const soft = new Map<string, string[]>()

/**
 * An icon's paths for the soft look. Lucide leaves a gap in a shape where a badge or a slash
 * crosses it (bell-check, eye-off), and a shape with a gap can't fill. When an icon's open pieces
 * trace a closed shape of the icon it's a version of, they're swapped for that whole shape; the
 * soft look then cuts the gap around the badge or slash itself.
 */
export function softPaths(icon: LucideIcon): string[] {
  const cached = soft.get(icon.name)
  if (cached) return cached
  let paths = toPaths(icon.node)
  const base = baseOf(icon.name)
  if (base) {
    for (const whole of toPaths(base.node)) {
      const shape = outline(whole)
      if (!shape.closed || paths.includes(whole)) continue
      const pieces = paths.filter((d) => {
        const o = outline(d)
        return !o.closed && o.length > 0 && o.pts.every((p) => onOutline(shape.pts, p, 0.8))
      })
      const traced = pieces.reduce((sum, d) => sum + outline(d).length, 0)
      // One to three pieces is a shape with a gap or two; more is a dashed outline (eye-dashed), which should stay dashed.
      if (pieces.length && pieces.length <= 3 && traced >= 0.3 * shape.length) paths = [whole, ...paths.filter((d) => !pieces.includes(d))]
    }
  }
  soft.set(icon.name, paths)
  return paths
}

/* ───────── Partners ───────── */

// Pairs whose names don't say they belong together.
const OPPOSITES: [string, string][] = [
  ['sun', 'moon'],
  ['play', 'pause'],
  ['menu', 'x'],
  ['volume-2', 'volume-x'],
  ['volume-1', 'volume-off'],
  ['maximize', 'minimize'],
  ['maximize-2', 'minimize-2'],
  ['expand', 'shrink'],
  ['smile', 'frown'],
  ['undo', 'redo'],
  ['undo-2', 'redo-2'],
  ['rewind', 'fast-forward'],
  ['sunrise', 'sunset'],
  ['circle', 'circle-check'],
  ['square', 'square-check'],
  ['plus', 'check'],
  ['copy', 'copy-check'],
  ['eye', 'eye-off'],
]

// The last of these that a name has is swapped for its opposite: arrow-up → arrow-down, zoom-in → zoom-out.
const SWAPS: [string, string][] = [
  ['up', 'down'],
  ['left', 'right'],
  ['open', 'closed'],
  ['open', 'close'],
  ['in', 'out'],
  ['plus', 'minus'],
  ['check', 'x'],
  ['upload', 'download'],
  ['increase', 'decrease'],
  ['high', 'low'],
  ['on', 'off'],
  ['sun', 'moon'],
  ['top', 'bottom'],
  ['start', 'end'],
  ['back', 'forward'],
  ['play', 'pause'],
]

// Endings that mark the other state of a base icon: bell ↔ bell-off, lock ↔ lock-open, file ↔ file-check.
const STATES = ['off', 'open', 'check']

/**
 * The icon each one turns into when pressed, by name: a known opposite, its other state
 * (bell to bell-off and back), or the same icon with one word swapped (arrow-up to arrow-down).
 * Icons with none are left out; they fill in or empty out instead.
 */
export function findPartners(names: string[]): Map<string, string> {
  const all = new Set(names)
  const partners = new Map<string, string>()
  for (const [a, b] of OPPOSITES) {
    if (!all.has(a) || !all.has(b)) continue
    partners.set(a, b)
    partners.set(b, a)
  }
  for (const name of names) {
    if (partners.has(name)) continue
    const words = name.split('-')
    const last = words[words.length - 1]
    // Back to the base: bell-off → bell.
    const base = words.slice(0, -1).join('-')
    if ([...STATES, 'closed'].includes(last) && all.has(base)) {
      partners.set(name, base)
      continue
    }
    // On to its other state: bell → bell-off.
    const state = STATES.map((s) => `${name}-${s}`).find((n) => all.has(n))
    if (state) {
      partners.set(name, state)
      continue
    }
    // One word swapped, starting from the end, where states usually are.
    search: for (let i = words.length - 1; i >= 0; i--) {
      for (const [a, b] of SWAPS) {
        const other = words[i] === a ? b : words[i] === b ? a : null
        if (!other) continue
        const swapped = [...words.slice(0, i), other, ...words.slice(i + 1)].join('-')
        if (all.has(swapped)) {
          partners.set(name, swapped)
          break search
        }
      }
    }
  }
  return partners
}

/** 'alarm-clock' → 'Alarm clock'. */
export const label = (name: string) => name.charAt(0).toUpperCase() + name.slice(1).replace(/-/g, ' ')

