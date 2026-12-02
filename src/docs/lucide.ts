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

const NUMBER = /[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/iy

/**
 * A path as points along it, one list per part (each M starts one): straight pieces as they are,
 * curves and arcs in steps of a quarter unit or less. Worked out here rather than by the browser,
 * which measures one point at a time and is far too slow across two thousand icons.
 */
function flatten(d: string): Point[][] {
  const parts: Point[][] = []
  let at = 0
  const skip = () => {
    while (at < d.length && /[\s,]/.test(d[at])) at++
  }
  const num = () => {
    skip()
    NUMBER.lastIndex = at
    const m = NUMBER.exec(d)
    if (!m) throw new Error('number expected')
    at += m[0].length
    return Number(m[0])
  }
  // Arc flags are one digit each and may run together: 'a5 5 0 01-8 6'.
  const flag = () => {
    skip()
    return d[at++] === '1'
  }
  let part: Point[] = []
  let [x, y, sx, sy, cx, cy] = [0, 0, 0, 0, 0, 0]
  let cmd = ''
  let last = ''
  const to = (px: number, py: number) => {
    part.push([px, py])
    x = px
    y = py
  }
  // A curve in steps no longer than a quarter unit, judged by the length of its control polygon.
  const curve = (controls: Point[], point: (t: number) => Point) => {
    const reach = controls.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - controls[i - 1][0], p[1] - controls[i - 1][1]) : 0), 0)
    const steps = Math.max(4, Math.ceil(reach / 0.25))
    for (let k = 1; k <= steps; k++) to(...point(k / steps))
  }
  const cubic = (x1: number, y1: number, x2: number, y2: number, ex: number, ey: number) => {
    const [x0, y0] = [x, y]
    curve(
      [[x0, y0], [x1, y1], [x2, y2], [ex, ey]],
      (t) => {
        const s = 1 - t
        return [s * s * s * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t * t * t * ex, s * s * s * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t * t * t * ey]
      },
    )
    ;[cx, cy] = [x2, y2]
  }
  const quad = (x1: number, y1: number, ex: number, ey: number) => {
    const [x0, y0] = [x, y]
    curve(
      [[x0, y0], [x1, y1], [ex, ey]],
      (t) => {
        const s = 1 - t
        return [s * s * x0 + 2 * s * t * x1 + t * t * ex, s * s * y0 + 2 * s * t * y1 + t * t * ey]
      },
    )
    ;[cx, cy] = [x1, y1]
  }
  // SVG's endpoint arc, turned into a centre and a sweep of angles (SVG spec, appendix B.2.4).
  const arc = (rx: number, ry: number, degrees: number, large: boolean, sweep: boolean, ex: number, ey: number) => {
    rx = Math.abs(rx)
    ry = Math.abs(ry)
    if ((ex === x && ey === y) || !rx || !ry) return to(ex, ey)
    const phi = (degrees * Math.PI) / 180
    const [cos, sin] = [Math.cos(phi), Math.sin(phi)]
    const [hx, hy] = [(x - ex) / 2, (y - ey) / 2]
    const px = cos * hx + sin * hy
    const py = -sin * hx + cos * hy
    const grow = (px * px) / (rx * rx) + (py * py) / (ry * ry)
    if (grow > 1) {
      rx *= Math.sqrt(grow)
      ry *= Math.sqrt(grow)
    }
    const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * py * py - ry * ry * px * px) / (rx * rx * py * py + ry * ry * px * px)))
    const [qx, qy] = [(k * rx * py) / ry, (-k * ry * px) / rx]
    const [ox, oy] = [cos * qx - sin * qy + (x + ex) / 2, sin * qx + cos * qy + (y + ey) / 2]
    const angle = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
    const start = angle(1, 0, (px - qx) / rx, (py - qy) / ry)
    let turn = angle((px - qx) / rx, (py - qy) / ry, (-px - qx) / rx, (-py - qy) / ry)
    if (!sweep && turn > 0) turn -= 2 * Math.PI
    if (sweep && turn < 0) turn += 2 * Math.PI
    const steps = Math.max(4, Math.ceil((Math.abs(turn) * Math.max(rx, ry)) / 0.25))
    for (let s = 1; s < steps; s++) {
      const t = start + (turn * s) / steps
      to(ox + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, oy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos)
    }
    to(ex, ey)
  }
  try {
    for (skip(); at < d.length; skip()) {
      if (/[a-z]/i.test(d[at])) cmd = d[at++]
      else if (!cmd) break
      const rel = cmd === cmd.toLowerCase()
      const [ox, oy] = rel ? [x, y] : [0, 0]
      const kind = cmd.toUpperCase()
      // A control point carries over only from a curve of the same kind.
      const smooth = (kinds: string): Point => (kinds.includes(last) ? [2 * x - cx, 2 * y - cy] : [x, y])
      switch (kind) {
        case 'M':
          if (part.length) parts.push(part)
          part = []
          to(ox + num(), oy + num())
          ;[sx, sy] = [x, y]
          // Pairs after a move are lines.
          cmd = rel ? 'l' : 'L'
          break
        case 'L':
          to(ox + num(), oy + num())
          break
        case 'H':
          to(ox + num(), y)
          break
        case 'V':
          to(x, oy + num())
          break
        case 'C':
          cubic(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num())
          break
        case 'S': {
          const [x1, y1] = smooth('CS')
          cubic(x1, y1, ox + num(), oy + num(), ox + num(), oy + num())
          break
        }
        case 'Q':
          quad(ox + num(), oy + num(), ox + num(), oy + num())
          break
        case 'T': {
          const [x1, y1] = smooth('QT')
          quad(x1, y1, ox + num(), oy + num())
          break
        }
        case 'A':
          arc(num(), num(), num(), flag(), flag(), ox + num(), oy + num())
          break
        case 'Z':
          to(sx, sy)
          break
        default:
          throw new Error(`unknown command ${cmd}`)
      }
      last = kind
    }
  } catch {
    // A path that doesn't parse is measured as far as it got.
  }
  if (part.length) parts.push(part)
  return parts
}

const outlines = new Map<string, { pts: Point[]; length: number; closed: boolean }>()

/** Points evenly along a path (one every half unit or so, at least 49), its length, and whether it closes. */
function outline(d: string) {
  let o = outlines.get(d)
  if (o) return o
  // Pieces within each part; a move to a new part isn't part of the length, as with the browser's own measure.
  const pieces = flatten(d).flatMap((part) => (part.length === 1 ? [[part[0], part[0]]] : part.slice(1).map((p, i) => [part[i], p])))
  const sizes = pieces.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))
  const length = sizes.reduce((s, l) => s + l, 0)
  const n = Math.max(48, Math.ceil(length / 0.5))
  const pts: Point[] = []
  let k = 0
  let passed = 0
  for (let i = 0; i <= n && pieces.length; i++) {
    const want = (length * i) / n
    while (k < pieces.length - 1 && passed + sizes[k] < want) passed += sizes[k++]
    const [[ax, ay], [bx, by]] = pieces[k]
    const t = sizes[k] ? Math.min(1, Math.max(0, (want - passed) / sizes[k])) : 0
    pts.push([ax + (bx - ax) * t, ay + (by - ay) * t])
  }
  if (!pts.length) pts.push([0, 0])
  const [first, last] = [pts[0], pts[pts.length - 1]]
  const closed = (d.match(/[Mm]/g) ?? []).length === 1 && (/z\s*$/i.test(d) || (length > 0 && Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.1))
  o = { pts, length, closed }
  outlines.set(d, o)
  return o
}

function onOutline(line: Point[], [x, y]: Point, tolerance: number) {
  const reach = tolerance * tolerance
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    const dx = bx - ax
    const dy = by - ay
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    const ex = x - ax - t * dx
    const ey = y - ay - t * dy
    if (ex * ex + ey * ey < reach) return true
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
 * The parts an icon adds to the icon it's a version of, when it is that icon with a badge or a
 * slash on top: everything else runs along the base's own lines, and wherever it leaves a gap in
 * them, a badge or slash sits close by. Undefined when it's a drawing of its own: lock-open is not
 * lock with a gap, and circle-dashed is a dashed circle, not a circle.
 */
function extrasOver(paths: string[], base: LucideIcon): string[] | undefined {
  const lines = toPaths(base.node).map((d) => outline(d))
  const shared = paths.filter((d) => outline(d).pts.every((p) => lines.some((l) => onOutline(l.pts, p, 0.8))))
  if (!shared.length) return undefined
  const extras = paths.filter((d) => !shared.includes(d))
  const pieces = shared.map((d) => outline(d).pts)
  const added = extras.map((d) => outline(d).pts)
  let covered = 0
  let total = 0
  for (const line of lines) {
    // A line in more than three pieces is dashed.
    if (pieces.filter((piece) => piece.every((p) => onOutline(line.pts, p, 0.8))).length > 3) return undefined
    for (const p of line.pts) {
      total++
      if (pieces.some((piece) => onOutline(piece, p, 0.8))) covered++
      else if (!added.some((extra) => onOutline(extra, p, 4))) return undefined
    }
  }
  return covered >= 0.6 * total ? extras : undefined
}

/**
 * An icon's paths for the soft look. Lucide leaves a gap in a shape where a badge or a slash
 * crosses it (bell-check, trash-off), and a shape with a gap can't fill. An icon that is another
 * icon with a badge or slash on top is drawn as that icon's soft shape with the extras added; the
 * soft look then cuts the gap around the badge or slash itself. Failing that, open pieces that
 * trace a closed shape of the base are swapped for the whole shape. Areas that Lucide only closes
 * off with lines that meet (a flag, a bin, a church) get a shape of their own, so they fill too.
 */
export function softPaths(icon: LucideIcon): string[] {
  const cached = soft.get(icon.name)
  if (cached) return cached
  let paths = toPaths(icon.node)
  const base = baseOf(icon.name)
  const extras = base && extrasOver(paths, base)
  if (base && extras) {
    paths = [...softPaths(base), ...extras]
    soft.set(icon.name, paths)
    return paths
  }
  if (base) {
    for (const whole of toPaths(base.node)) {
      const shape = outline(whole)
      if (!shape.closed || paths.includes(whole)) continue
      const pieces = paths.filter((d) => {
        const o = outline(d)
        return !o.closed && o.length > 0 && o.pts.every((p) => onOutline(shape.pts, p, 0.8))
      })
      const traced = pieces.reduce((sum, d) => sum + outline(d).length, 0)
      // Each gap has a badge or slash beside it; a shape cut short on purpose (star-half) stays as drawn.
      const rest = paths.filter((d) => !pieces.includes(d)).map((d) => outline(d).pts)
      const gapsCovered = shape.pts.every((p) => pieces.some((d) => onOutline(outline(d).pts, p, 0.8)) || rest.some((r) => onOutline(r, p, 4)))
      // One to three pieces is a shape with a gap or two; more is a dashed outline (eye-dashed), which should stay dashed.
      if (pieces.length && pieces.length <= 3 && traced >= 0.3 * shape.length && gapsCovered) paths = [whole, ...paths.filter((d) => !pieces.includes(d))]
    }
  }
  if (!LETTERING.test(icon.name)) paths = fillEnclosed(closeOpenShapes(paths))
  soft.set(icon.name, paths)
  return paths
}

/* ───────── Shapes left open ───────── */

function inside(poly: Point[], [x, y]: Point) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

const unit = ([x, y]: Point): Point => {
  const l = Math.hypot(x, y) || 1
  return [x / l, y / l]
}

/**
 * Closes outlines that Lucide leaves open but are shapes all the same, so they fill:
 * - one that runs behind another shape: both its ends stop at the same closed shape, which the
 *   straight line between them passes through (a clipboard's board behind its clip, a printer's
 *   body behind the paper). That shape is then set apart from it by a gap.
 * - one with a neck: its ends sit side by side and point the same way, out from the shape, with
 *   nothing between them (a lightbulb's glass above its base).
 */
function closeOpenShapes(paths: string[]): string[] {
  const shapes = paths.filter((d) => outline(d).closed).map((d) => outline(d).pts)
  const others = (d: string) => paths.filter((o) => o !== d).map((o) => outline(o).pts)
  return paths.map((d) => {
    const { pts, closed, length } = outline(d)
    if (closed || (d.match(/[Mm]/g) ?? []).length > 1) return d
    const [start, end] = [pts[0], pts[pts.length - 1]]
    const gap = Math.hypot(end[0] - start[0], end[1] - start[1])
    if (gap < 0.5 || length < 2 * gap) return d
    const middle: Point = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
    const behind = shapes.some(
      (s) => onOutline(s, start, 0.8) && onOutline(s, end, 0.8) && inside(s, middle) && !onOutline(s, middle, 0.6),
    )
    if (behind) return `${d}Z`
    if (gap > 7 || length < 3 * gap) return d
    // Which way each end points, out from the line: measured a unit back.
    const back = Math.min(2, pts.length - 1)
    const outStart = unit([start[0] - pts[back][0], start[1] - pts[back][1]])
    const outEnd = unit([end[0] - pts[pts.length - 1 - back][0], end[1] - pts[pts.length - 1 - back][1]])
    const across = unit([end[0] - start[0], end[1] - start[1]])
    // Within about 50° of each other: a bulb's neck flares a little; a power sign's arc ends splay apart.
    const parallel = outStart[0] * outEnd[0] + outStart[1] * outEnd[1] > 0.6
    const square = Math.abs(outStart[0] * across[0] + outStart[1] * across[1]) < 0.5
    // The shape itself lies on the far side of the gap from where the ends point.
    const [cx, cy] = pts.reduce<Point>(([sx, sy], [x, y]) => [sx + x / pts.length, sy + y / pts.length], [0, 0])
    const side = (v: Point) => Math.sign(across[0] * v[1] - across[1] * v[0])
    const away = side([cx - start[0], cy - start[1]]) === -side(outStart)
    // Nothing crosses the gap, and the ends stand free: a door's ends rest on a wall, and it stays a doorway.
    const rest = others(d)
    const clear = !rest.some((o) => o.some((p, i) => i > 0 && cross(start, end, o[i - 1], p)))
    const free = !rest.some((o) => onOutline(o, start, 0.8) || onOutline(o, end, 0.8))
    return parallel && square && away && clear && free ? `${d}Z` : d
  })
}

/* ───────── Areas drawn as lines ───────── */

// Lucide often draws a shape as lines that only meet: a flag runs back into its pole, a bin's sides
// stop at its lid, a church is walls under roofs. There's no closed path to fill, so the icon is
// drawn on a fine grid and flooded from outside; whatever the flood can't reach is enclosed. Each
// enclosed area roomy enough to read as solid becomes a closed path along the middle of the lines
// around it, and lines that only trace its edge are dropped, since its outline now draws them.

/** Letters, numbers, currency and other signs: their counters (the hole in an A) stay open. So do drawings whose lines only mark a shape out. */
const LETTERING =
  /^(letter|letters|a-|case-|heading|type|text|baseline|bold|italic|underline|strikethrough|subscript|superscript|spell|whole-word|regex|ligature|languages|pilcrow|hash|omega|sigma|pi$|lambda|ampersand|at-sign|numbers|binary|section|signature|zodiac|vector-|graph-ring|goal$|lasso)|(ruble|bitcoin|dollar|euro|pound|yen|yuan|rupee|lira|franc|peso|naira|taka|tenge|lari|dram|manat|hryvnia|shekel|baht|cedi|won|dong|rial|riyal|real|rand|zloty|krona)(-|$)/

const PX = 8 // grid cells per unit
const PAD = 2 // units of clear grid around the 24 × 24 icon
const SIDE = (24 + 2 * PAD) * PX
/** How far an area's middle must be from the lines around it to fill. Narrower ones, like the hole in a mug's handle, stay open. */
const ROOMY = 1.25

let grid: CanvasRenderingContext2D | null = null

/** Which grid cells the icon covers, drawn at Lucide's own weight. Closed shapes count whole. */
function ink(paths: string[]) {
  if (!grid) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = SIDE
    grid = canvas.getContext('2d', { willReadFrequently: true })!
  }
  const g = grid
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, SIDE, SIDE)
  g.setTransform(PX, 0, 0, PX, PAD * PX, PAD * PX)
  g.lineWidth = 2
  g.lineCap = g.lineJoin = 'round'
  for (const d of paths) {
    g.stroke(new Path2D(d))
    // A closed shape, or one that opens with a closed part and carries on (headset, utensils).
    const closed = outline(d).closed ? d : /^[Mm][^Mm]*[Zz]/.exec(d)?.[0]
    if (closed) g.fill(new Path2D(closed))
  }
  const { data } = g.getImageData(0, 0, SIDE, SIDE)
  const cells = new Uint8Array(SIDE * SIDE)
  for (let i = 0; i < cells.length; i++) cells[i] = data[4 * i + 3] >= 128 ? 1 : 0
  return cells
}

/** Groups of touching clear cells (up, down, left, right). The first group is the outside. */
function areas(inked: Uint8Array) {
  const seen = new Uint8Array(inked.length)
  const grow = (start: number) => {
    const cells = [start]
    seen[start] = 1
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k]
      const x = i % SIDE
      for (const j of [i - SIDE, i + SIDE, x > 0 ? i - 1 : -1, x < SIDE - 1 ? i + 1 : -1]) {
        if (j < 0 || j >= inked.length || inked[j] || seen[j]) continue
        seen[j] = 1
        cells.push(j)
      }
    }
    return cells
  }
  // The corner is always clear, so the first group is everything outside the icon.
  const groups = [grow(0)]
  for (let i = 0; i < inked.length; i++) if (!inked[i] && !seen[i]) groups.push(grow(i))
  return groups
}

/** Each cell's distance to the nearest cell of `from`, in cells: a two-pass estimate, good to a few percent. */
function distances(from: Uint8Array) {
  const d = new Float32Array(from.length)
  for (let i = 0; i < d.length; i++) d[i] = from[i] ? 0 : Infinity
  const D = Math.SQRT2
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const i = y * SIDE + x
      let v = d[i]
      if (x > 0) v = Math.min(v, d[i - 1] + 1)
      if (y > 0) {
        v = Math.min(v, d[i - SIDE] + 1)
        if (x > 0) v = Math.min(v, d[i - SIDE - 1] + D)
        if (x < SIDE - 1) v = Math.min(v, d[i - SIDE + 1] + D)
      }
      d[i] = v
    }
  for (let y = SIDE - 1; y >= 0; y--)
    for (let x = SIDE - 1; x >= 0; x--) {
      const i = y * SIDE + x
      let v = d[i]
      if (x < SIDE - 1) v = Math.min(v, d[i + 1] + 1)
      if (y < SIDE - 1) {
        v = Math.min(v, d[i + SIDE] + 1)
        if (x < SIDE - 1) v = Math.min(v, d[i + SIDE + 1] + D)
        if (x > 0) v = Math.min(v, d[i + SIDE - 1] + D)
      }
      d[i] = v
    }
  return d
}

/**
 * The outlines of the filled cells, as rings of points in grid units (marching squares). Each ring
 * runs with the filled side on its right, so outer edges wind one way and holes the other.
 */
function rings(filled: Uint8Array): Point[][] {
  // The edge each step leaves from and arrives at, per cell: crossing points sit midway along a cell's sides.
  const next = new Map<number, number>()
  const at = new Map<number, Point>()
  const key = (x: number, y: number) => Math.round(2 * y) * (2 * SIDE + 2) + Math.round(2 * x)
  const mid = (x: number, y: number, edge: number): Point =>
    [
      [x + 0.5, y],
      [x + 1, y + 0.5],
      [x + 0.5, y + 1],
      [x, y + 0.5],
    ][edge] as Point
  for (let y = 0; y < SIDE - 1; y++)
    for (let x = 0; x < SIDE - 1; x++) {
      // Corners clockwise from the top left; edge k runs from corner k to corner k + 1.
      const c = [filled[y * SIDE + x], filled[y * SIDE + x + 1], filled[(y + 1) * SIDE + x + 1], filled[(y + 1) * SIDE + x]]
      const count = c[0] + c[1] + c[2] + c[3]
      if (count === 0 || count === 4) continue
      // Runs of filled corners, clockwise. Diagonal pairs stay apart, as two runs of one.
      const runs: [number, number][] = []
      for (let k = 0; k < 4; k++) {
        if (!c[k] || c[(k + 3) % 4]) continue
        let last = k
        while (c[(last + 1) % 4] && (last + 1) % 4 !== k) last = (last + 1) % 4
        runs.push([k, last])
      }
      for (const [first, last] of runs) {
        const a = mid(x, y, last)
        const b = mid(x, y, (first + 3) % 4)
        next.set(key(...a), key(...b))
        at.set(key(...a), a)
        at.set(key(...b), b)
      }
    }
  const out: Point[][] = []
  for (const start of next.keys()) {
    if (!next.has(start)) continue
    const ring: Point[] = []
    let k: number | undefined = start
    while (k !== undefined && next.has(k)) {
      ring.push(at.get(k)!)
      const n: number = next.get(k)!
      next.delete(k)
      k = n
    }
    // Grid cells are centred half a cell in; then to icon units.
    out.push(ring.map(([x, y]) => [(x + 0.5) / PX - PAD, (y + 0.5) / PX - PAD]))
  }
  return out
}

const signedArea = (pts: Point[]) => pts.reduce((s, [x, y], i) => s + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0) / 2

/** Drops points that sit within `tolerance` of a straight line through their neighbours (Douglas–Peucker). */
function simplify(pts: Point[], tolerance: number): Point[] {
  if (pts.length < 3) return pts
  const [ax, ay] = pts[0]
  const [bx, by] = pts[pts.length - 1]
  const dx = bx - ax
  const dy = by - ay
  const len = Math.hypot(dx, dy) || 1
  let far = 0
  let index = 0
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]
    const d = dx || dy ? Math.abs(dy * x - dx * y + bx * ay - by * ax) / len : Math.hypot(x - ax, y - ay)
    if (d > far) {
      far = d
      index = i
    }
  }
  if (far <= tolerance) return [pts[0], pts[pts.length - 1]]
  return [...simplify(pts.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(pts.slice(index), tolerance)]
}

/** A closed ring, simplified: split where it's farthest from its first point, so both halves are open lines. */
function simplifyRing(ring: Point[], tolerance: number) {
  const [x0, y0] = ring[0]
  let far = 0
  ring.forEach(([x, y], i) => {
    if (Math.hypot(x - x0, y - y0) > Math.hypot(ring[far][0] - x0, ring[far][1] - y0)) far = i
  })
  const a = simplify(ring.slice(0, far + 1), tolerance)
  const b = simplify([...ring.slice(far), ring[0]], tolerance)
  return [...a.slice(0, -1), ...b.slice(0, -1)]
}

/** Where two straight pieces meet, as fractions along each (from the first point, up to but not including the last); undefined if they miss. */
function cross([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point, [dx, dy]: Point) {
  const rx = bx - ax
  const ry = by - ay
  const sx = dx - cx
  const sy = dy - cy
  const den = rx * sy - ry * sx
  if (!den) return undefined
  const t = ((cx - ax) * sy - (cy - ay) * sx) / den
  const u = ((cx - ax) * ry - (cy - ay) * rx) / den
  return t >= 0 && t < 1 && u >= 0 && u < 1 ? { t, u } : undefined
}

/** Which side of the line from `a` through `b` the point is on: 1, -1, or 0 on it. */
const side = ([ax, ay]: Point, [bx, by]: Point, [x, y]: Point) => Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax))

/**
 * Points where two lines pass right through each other, rather than meet or end on one another:
 * the corners of the square in a crop mark, where a rope loops over itself. Both lines must run on
 * at least a unit past the crossing.
 */
function crossings(paths: string[]): Point[] {
  const lines = paths
    .filter((d) => (d.match(/[Mm]/g) ?? []).length === 1 && !outline(d).closed)
    .map((d) => {
      const { pts, length } = outline(d)
      return { pts, length, step: length / (pts.length - 1) }
    })
  const found: Point[] = []
  lines.forEach((a, ia) =>
    lines.slice(ia).forEach((b, k) => {
      const same = k === 0
      for (let i = 0; i < a.pts.length - 1; i++)
        for (let j = same ? i + 2 : 0; j < b.pts.length - 1; j++) {
          const hit = cross(a.pts[i], a.pts[i + 1], b.pts[j], b.pts[j + 1])
          if (!hit) continue
          const sa = (i + hit.t) * a.step
          const sb = (j + hit.u) * b.step
          if (Math.min(sa, a.length - sa, sb, b.length - sb) < 1 || (same && Math.abs(sa - sb) < 2)) continue
          // A unit either way along each line, they're on opposite sides of the other: they pass through, not just touch (an hourglass's waist).
          const at = (line: typeof a, s: number) => line.pts[Math.max(0, Math.min(line.pts.length - 1, Math.round(s / line.step)))]
          const [a0, a1, b0, b1] = [at(a, sa - 1), at(a, sa + 1), at(b, sb - 1), at(b, sb + 1)]
          if (side(b0, b1, a0) * side(b0, b1, a1) >= 0 || side(a0, a1, b0) * side(a0, a1, b1) >= 0) continue
          const [x, y] = a.pts[i]
          found.push([x + (a.pts[i + 1][0] - x) * hit.t, y + (a.pts[i + 1][1] - y) * hit.t])
        }
    }),
  )
  return found
}

/**
 * Enclosed areas that sit in one corner of a crossing: gaps between lines that pass through each
 * other, not shapes. An area that surrounds a crossing (the cross on a church) still counts.
 */
function betweenCrossings(paths: string[], label: Int32Array) {
  const gaps = new Set<number>()
  const [inner, outer] = [2 * PX, 3 * PX]
  for (const [x, y] of crossings(paths)) {
    const [gx, gy] = [(x + PAD) * PX, (y + PAD) * PX]
    const counts = new Map<number, number>()
    let ring = 0
    for (let cy = Math.floor(gy - outer); cy <= gy + outer; cy++)
      for (let cx = Math.floor(gx - outer); cx <= gx + outer; cx++) {
        const r = Math.hypot(cx + 0.5 - gx, cy + 0.5 - gy)
        if (r < inner || r > outer || cx < 0 || cy < 0 || cx >= SIDE || cy >= SIDE) continue
        ring++
        const id = label[cy * SIDE + cx]
        if (id > 0) counts.set(id, (counts.get(id) ?? 0) + 1)
      }
    for (const [id, n] of counts) if (n < 0.35 * ring) gaps.add(id)
  }
  return gaps
}

/** The icon's paths with each enclosed area as a shape of its own, and the lines that only outlined it dropped. */
function fillEnclosed(paths: string[]): string[] {
  if (typeof document === 'undefined') return paths
  const inked = ink(paths)
  const [, ...enclosed] = areas(inked)
  if (!enclosed.length) return paths
  const toInk = distances(inked)
  // A loop smaller than the closed shape its ends rest on is a handle, and the area inside it is a
  // hole: a lock's shackle, a bag's handle. (A bigger one is a body under a roof, like a shop's.)
  const closedShapes = paths.filter((d) => outline(d).closed).map((d) => outline(d).pts)
  const loops = paths
    .filter((d) => !outline(d).closed && (d.match(/[Mm]/g) ?? []).length === 1)
    .map((d) => outline(d).pts)
    .flatMap((pts) => {
      const ends = [pts[0], pts[pts.length - 1]]
      const rest = closedShapes.find(
        (s) => ends.every((e) => inside(s, e) || onOutline(s, e, 0.8)) && Math.abs(signedArea(pts)) < Math.abs(signedArea(s)),
      )
      return rest ? [{ pts, rest }] : []
    })
  // Roomy enough to read as solid: narrower areas, like the hole in a mug's handle, stay open.
  const roomy = enclosed.map((cells) => {
    let deepest = cells[0]
    for (const i of cells) if (toInk[i] > toInk[deepest]) deepest = i
    if (toInk[deepest] / PX < ROOMY) return false
    const middle: Point = [((deepest % SIDE) + 0.5) / PX - PAD, (Math.floor(deepest / SIDE) + 0.5) / PX - PAD]
    return !loops.some(({ pts, rest }) => inside(pts, middle) && !inside(rest, middle))
  })
  if (!roomy.some(Boolean)) return paths
  const label = new Int32Array(inked.length)
  enclosed.forEach((cells, id) => roomy[id] && cells.forEach((i) => (label[i] = id + 1)))
  const gaps = betweenCrossings(paths, label)
  const chosen = new Uint8Array(inked.length)
  let any = false
  enclosed.forEach((cells, id) => {
    if (!roomy[id] || gaps.has(id + 1)) return
    for (const i of cells) chosen[i] = 1
    any = true
  })
  if (!any) return paths
  // A narrow area walled in mostly by solid is a slot in it, like a doorway: it's solid too, so the
  // door becomes a line inside the shape, which the soft look leaves out. A handle's hole mostly
  // looks out, and stays open.
  const slots: number[][] = []
  enclosed.forEach((cells, id) => {
    if (roomy[id]) return
    const own = new Uint8Array(inked.length)
    for (const i of cells) own[i] = 1
    const near = distances(own)
    let solid = 0
    let open = 0
    for (let i = 0; i < near.length; i++) {
      if (near[i] === 0 || near[i] > 3 * PX || inked[i]) continue
      if (chosen[i]) solid++
      else open++
    }
    if (solid > 0.55 * (solid + open)) slots.push(cells)
  })
  for (const cells of slots) for (const i of cells) chosen[i] = 1
  // Out from each area to the middle of the lines around it: a line is 2 units wide, so 1 unit in.
  const fromChosen = distances(chosen)
  const filled = new Uint8Array(inked.length)
  for (let i = 0; i < filled.length; i++) filled[i] = chosen[i] || (inked[i] && fromChosen[i] <= PX) ? 1 : 0
  // Where an area meets a small closed shape (a truck's wheel), it runs on a little behind it, so the
  // shape sits across its edge and the soft look sets it apart with a gap. Bigger shapes (a trophy's
  // cup above its stem) just meet it.
  let room = 0
  for (const c of chosen) room += c
  room /= PX * PX
  for (const d of paths) {
    if (!outline(d).closed || Math.abs(signedArea(outline(d).pts)) > room / 2) continue
    const shape = ink([d])
    let meets = false
    for (let i = 0; i < shape.length && !meets; i++) meets = shape[i] === 1 && fromChosen[i] <= PX
    if (meets) for (let i = 0; i < shape.length; i++) if (shape[i] && fromChosen[i] <= 2.5 * PX) filled[i] = 1
  }
  const shapes = rings(filled)
    .filter((r) => signedArea(r) > 0)
    .map((r) => simplifyRing(r, 0.11))
  // Where a line runs along an area's edge, the area's own outline draws it now. What's left of the
  // line is what runs inside (a divider, a door) or out past it (a lid's ends), each stretch reaching
  // back to the edge; cut whole, a line along the edge would leave a thin ghost of an outline.
  const edges = shapes.map((s) => [...s, s[0]])
  const points = (s: Point[]) => s.map(([x, y]) => `${+x.toFixed(2)} ${+y.toFixed(2)}`).join('L')
  const kept = paths.flatMap((d) => {
    const { pts, closed } = outline(d)
    if (closed) return [d]
    const along = pts.map((p) => edges.some((edge) => onOutline(edge, p, 0.8)))
    if (!along.some(Boolean)) return [d]
    if (along.every(Boolean)) return []
    // Dots and other paths in several parts stay whole.
    if ((d.match(/[Mm]/g) ?? []).length > 1) return [d]
    const stretches: Point[][] = []
    let stretch: Point[] = []
    pts.forEach((p, i) => {
      if (!along[i]) {
        if (!stretch.length && i > 0) stretch.push(pts[i - 1])
        stretch.push(p)
      } else if (stretch.length) {
        stretches.push([...stretch, p])
        stretch = []
      }
    })
    if (stretch.length) stretches.push(stretch)
    // Half a unit or so of line is a crumb where the line turns onto the edge.
    return stretches.filter((s) => s.length > 3).map((s) => `M${points(s)}`)
  })
  return [...shapes.map((s) => `M${points(s)}Z`), ...kept]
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

