import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'
import { prefersReducedMotion } from '@/lib/motion'
import { playSquish } from '@/sounds/squish/squish'
import { solidPath, type SolidLayer } from './solid'

/**
 * Two states of one icon, each a list of SVG paths on a 24 × 24 grid, like Lucide's icons.
 * Closed paths (ending in Z) are filled; open ones are drawn as lines. A path with several
 * parts (more than one M) is split into its parts. Parts without a partner shrink away to a point.
 */
export interface SoftIconShape {
  from: string[]
  to: string[]
  /**
   * How parts find their partner. 'order' (default): part n of `from` becomes part n of `to`,
   * for hand-made pairs. 'nearest': each part becomes the closest one of a similar size,
   * for any two icons that weren't drawn to go together.
   */
  match?: 'order' | 'nearest'
}

/**
 * soft: one colour, drawn the way a logo is inverted: shapes fill, and details show as gaps in them
 * rather than as outlines. Shapes are filled and traced with a thick round stroke, which softens the
 * corners. Whatever sits inside a filled shape is cut out of it (the check in a circle, the pupil of
 * an eye), whole if it's small (a contact card's head). A line that crosses a filled shape (the slash
 * of an "off" icon), or a shape that sits across its edge (a clipboard's clip, a truck's
 * wheels), gets a gap cut around it. A doorway, which would leave a sliver standing in a notch, is
 * left out, and a line that runs along a shape's edge blends into it instead of being cut. At rest
 * the result is one filled path whose pieces stand apart with rounded corners: a cut runs right
 * through a rim rather than stopping a hair short of it (a globe falls into separate segments).
 * line: outlines only, at Lucide's own weight.
 */
export type SoftIconVariant = 'soft' | 'line'

const STROKE: Record<SoftIconVariant, number> = { soft: 2.5, line: 2 }
/** Width of a cut-out inside a filled shape. */
const CUT = 2
/** Clear space either side of a line that crosses a filled shape. */
const GAP = 1.5

/* ───────── The set ───────── */

// Sun rays: eight short lines from radius 7.5 to 9.5.
const rays = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4
  const p = (r: number) => `${(12 + Math.sin(a) * r).toFixed(2)} ${(12 - Math.cos(a) * r).toFixed(2)}`
  return `M${p(7.5)} ${p(9.5)}`
})

export const softIcons = {
  /** Menu to close: the top and bottom lines cross, the middle one shrinks away. */
  menu: {
    from: ['M5 7h14', 'M5 17h6', 'M5 12h10'],
    to: ['M6.5 6.5 17.5 17.5', 'M6.5 17.5 17.5 6.5'],
  },
  /** Play to pause: each half of the triangle becomes a bar. */
  play: {
    from: ['M7 5 12.5 8.35v7.3L7 19Z', 'M12 8.04 18.5 12 12 15.96Z'],
    to: ['M6.5 5H9v14H6.5Z', 'M15 5h2.5v14H15Z'],
  },
  /** Sun to moon: the rays pull in and the disc is bitten into a crescent. */
  theme: {
    from: ['M12 8.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7Z', ...rays],
    to: ['M10.74 5.11A7 7 0 1 0 18.89 13.26A6 6 0 0 1 10.74 5.11Z'],
  },
  /** Bolt to flame. */
  spark: {
    from: ['M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14Z'],
    to: ['M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5Z'],
  },
  /** Lock to unlock: the shackle lifts and swings open. */
  lock: {
    from: ['M7.5 11h9a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 18.5v-6A1.5 1.5 0 0 1 7.5 11Z', 'M8.5 12V8.5a3.5 3.5 0 0 1 7 0V12'],
    to: ['M7.5 11h9a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 18.5v-6A1.5 1.5 0 0 1 7.5 11Z', 'M8.5 12V6.5a3.5 3.5 0 0 1 7 0V7'],
  },
  /** Expand to collapse: the corners slide in along the arrows. */
  expand: {
    from: ['M14 5h5v5', 'M19 5 13.5 10.5', 'M5 19 10.5 13.5', 'M10 19H5v-5'],
    to: ['M13.5 5.5v5h5', 'M19 5 13.5 10.5', 'M5 19 10.5 13.5', 'M10.5 18.5v-5h-5'],
  },
  /** Music to headphones: the beam bends into the band and the notes become the ear cups. */
  music: {
    from: ['M9 17.5V6l10-2v11.5', 'M6.5 15a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5Z', 'M16.5 13a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5Z'],
    to: ['M5 15v-3a7 7 0 0 1 14 0v3', 'M4 14h3v5H4Z', 'M17 14h3v5h-3Z'],
  },
  /** Add to added: the plus folds into a check. */
  add: {
    from: ['M12 5v14', 'M5 12h14'],
    to: ['M9.5 17 19 7', 'M5 12.5 9.5 17'],
  },
  /** Volume to mute: the sound waves cross into an X. */
  volume: {
    from: ['M4.5 9.5H7l4-3.5v12l-4-3.5H4.5Z', 'M15 9.5a3.5 3.5 0 0 1 0 5', 'M17.5 6.5a7 7 0 0 1 0 11'],
    to: ['M4.5 9.5H7l4-3.5v12l-4-3.5H4.5Z', 'M15.5 9.5l5 5', 'M15.5 14.5l5-5'],
  },
} satisfies Record<string, SoftIconShape>

/* ───────── Morphing ───────── */

type Point = [number, number]

// Every path is walked at this many evenly spaced points, so any two paths can be blended point by point.
const POINTS = 80

const samples = new Map<string, Point[]>()

const area = (pts: Point[]) => pts.reduce((sum, [x, y], i) => {
  const [nx, ny] = pts[(i + 1) % pts.length]
  return sum + x * ny - nx * y
}, 0) / 2

const NUMBER = String.raw`[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?`
const RELATIVE_MOVE = new RegExp(String.raw`^m\s*(${NUMBER})\s*,?\s*(${NUMBER})\s*,?\s*`, 'i')
const NUMBER_AT = new RegExp(NUMBER, 'iy')

/** Pieces per unit of length that a curve or arc is cut into: fine enough that a 24px icon is off by under 0.03px. */
const PIECES_PER_UNIT = 4
const piecesFor = (length: number) => Math.min(256, Math.max(2, Math.ceil(length * PIECES_PER_UNIT)))

/**
 * A path traced as a polyline, worked out in plain code rather than measured by the browser (which
 * walks the whole path again for every point asked for, and makes the page check its layout first).
 * Curves and arcs are cut into short straight pieces. Also returns where the pen ends up. Like a
 * browser, it draws up to anything it can't read and stops there.
 */
function trace(d: string): { pts: Point[]; end: Point } {
  const pts: Point[] = []
  let i = 0
  let broken = false
  const skip = () => {
    while (i < d.length && /[\s,]/.test(d[i])) i++
  }
  const num = () => {
    skip()
    NUMBER_AT.lastIndex = i
    const m = NUMBER_AT.exec(d)
    if (!m) {
      broken = true
      return 0
    }
    i += m[0].length
    return Number(m[0])
  }
  // Arc flags are one digit each and may run together, as in "a1 1 0 011 1".
  const flag = () => {
    skip()
    return d[i++] === '1'
  }
  let [x, y] = [0, 0]
  let [sx, sy] = [0, 0] // where the subpath started, for Z
  let [cx, cy] = [0, 0] // the last control point, for S and T
  let cmd = ''
  let prev = ''
  const to = (nx: number, ny: number) => {
    pts.push([nx, ny])
    ;[x, y] = [nx, ny]
  }
  const bezier = (c: number[]) => {
    // c holds the control points after the start, then the end: [x1, y1, (x2, y2,) x, y].
    const p = [x, y, ...c]
    let hull = 0
    for (let k = 2; k < p.length; k += 2) hull += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1])
    const n = piecesFor(hull)
    const cubic = p.length === 8
    for (let k = 1; k <= n; k++) {
      const t = k / n
      const u = 1 - t
      const w = cubic ? [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] : [u * u, 2 * u * t, t * t]
      let px = 0
      let py = 0
      w.forEach((wj, j) => {
        px += wj * p[2 * j]
        py += wj * p[2 * j + 1]
      })
      pts.push([px, py])
    }
    ;[x, y] = [p[p.length - 2], p[p.length - 1]]
    ;[cx, cy] = [p[p.length - 4], p[p.length - 3]]
  }
  // An arc as the SVG spec defines it: from its ends and radii to its centre and angles.
  const arc = (rx: number, ry: number, rotation: number, large: boolean, sweep: boolean, ex: number, ey: number) => {
    rx = Math.abs(rx)
    ry = Math.abs(ry)
    if ((ex === x && ey === y) || !rx || !ry) return to(ex, ey)
    const phi = (rotation * Math.PI) / 180
    const [cos, sin] = [Math.cos(phi), Math.sin(phi)]
    const [hx, hy] = [(x - ex) / 2, (y - ey) / 2]
    const x1 = cos * hx + sin * hy
    const y1 = -sin * hx + cos * hy
    const grow = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry)
    if (grow > 1) {
      rx *= Math.sqrt(grow)
      ry *= Math.sqrt(grow)
    }
    const top = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1
    const bottom = rx * rx * y1 * y1 + ry * ry * x1 * x1
    const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, top / bottom))
    const [ox, oy] = [(k * rx * y1) / ry, (-k * ry * x1) / rx]
    const [mx, my] = [cos * ox - sin * oy + (x + ex) / 2, sin * ox + cos * oy + (y + ey) / 2]
    const angle = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
    const [ux, uy] = [(x1 - ox) / rx, (y1 - oy) / ry]
    const start = angle(1, 0, ux, uy)
    let turn = angle(ux, uy, (-x1 - ox) / rx, (-y1 - oy) / ry)
    if (!sweep && turn > 0) turn -= 2 * Math.PI
    else if (sweep && turn < 0) turn += 2 * Math.PI
    const n = piecesFor(Math.abs(turn) * Math.max(rx, ry))
    for (let j = 1; j < n; j++) {
      const a = start + (turn * j) / n
      const [ax, ay] = [rx * Math.cos(a), ry * Math.sin(a)]
      pts.push([mx + cos * ax - sin * ay, my + sin * ax + cos * ay])
    }
    to(ex, ey)
  }

  skip()
  while (i < d.length && !broken) {
    if (/[a-z]/i.test(d[i])) cmd = d[i++]
    // A number with no letter repeats the last command; after a move, it's a line.
    else if (cmd === 'M') cmd = 'L'
    else if (cmd === 'm') cmd = 'l'
    const rel = cmd === cmd.toLowerCase()
    const [bx, by] = rel ? [x, y] : [0, 0]
    // S and T mirror the last control point, if the command before was a curve of their kind.
    const mirror = (kinds: string) => (prev && kinds.includes(prev.toLowerCase()) ? [2 * x - cx, 2 * y - cy] : [x, y])
    // Numbers are read into a list first, so a path cut short adds nothing half-read.
    const read = (n: number) => Array.from({ length: n }, num)
    // Points given in the command's own frame (from the pen when it's lower case), as x, y pairs.
    const at = (n: number) => read(2 * n).map((v, k) => v + (k % 2 ? by : bx))
    const c = cmd.toLowerCase()
    if (c === 'z') to(sx, sy)
    else if (c === 'h' || c === 'v') {
      const [v] = read(1)
      if (broken) break
      if (c === 'h') to(bx + v, y)
      else to(x, by + v)
    } else if (c === 'a') {
      const [rx, ry, rotation] = read(3)
      const [large, sweep] = [flag(), flag()]
      const [ex, ey] = at(1)
      if (broken) break
      arc(rx, ry, rotation, large, sweep, ex, ey)
    } else {
      const counts: Record<string, number> = { m: 1, l: 1, c: 3, s: 2, q: 2, t: 1 }
      if (!(c in counts)) break
      const p = at(counts[c])
      if (broken) break
      if (c === 'm') {
        ;[sx, sy] = [p[0], p[1]]
        to(sx, sy)
      } else if (c === 'l') to(p[0], p[1])
      else if (c === 's') bezier([...mirror('cs'), ...p])
      else if (c === 't') {
        const q = mirror('qt')
        bezier([...q, ...p])
        // A quadratic's only control point is the one T mirrors next time.
        ;[cx, cy] = q
      } else bezier(p)
    }
    prev = cmd
    skip()
  }
  return { pts, end: [x, y] }
}

/** Splits a path at each M into parts that stand on their own. A relative m is made absolute. */
function split(d: string): string[] {
  const starts = [...d.matchAll(/[Mm]/g)].map((m) => m.index ?? 0)
  if (starts.length <= 1) return [d.trim()]
  return starts.map((start, i) => {
    let part = d.slice(start, starts[i + 1]).trim()
    const move = i > 0 && part[0] === 'm' ? RELATIVE_MOVE.exec(part) : null
    if (move) {
      // A relative move starts from wherever the path before it ended.
      const [ex, ey] = trace(d.slice(0, start)).end
      let rest = part.slice(move[0].length)
      // Numbers straight after a move are relative lines.
      if (/^[-.\d]/.test(rest)) rest = `l${rest}`
      part = `M${ex + Number(move[1])} ${ey + Number(move[2])}${rest}`
    }
    return part
  })
}

/** Points along a path. A line is walked there and back, so it closes into a loop with no area. */
function sample(d: string): Point[] {
  const cached = samples.get(d)
  if (cached) return cached
  const line = trace(d).pts
  if (!line.length) line.push([0, 0])
  // How far along the path each corner of the polyline is.
  const along = [0]
  for (let k = 1; k < line.length; k++) along.push(along[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]))
  const length = along[along.length - 1]
  // The point `l` along the path. Asked for in order, so the search carries on from the last piece.
  let piece = 1
  const at = (l: number): Point => {
    if (l <= 0 || line.length === 1) return line[0]
    if (l < along[piece - 1]) piece = 1
    while (piece < line.length - 1 && along[piece] < l) piece++
    const [a, b] = [line[piece - 1], line[piece]]
    const span = along[piece] - along[piece - 1]
    const f = span ? Math.min(1, (l - along[piece - 1]) / span) : 0
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
  }
  let pts: Point[]
  // Closed: it ends in Z, or it ends where it started (Lucide often leaves the Z off).
  const [start, end] = [at(0), at(length)]
  if (/z\s*$/i.test(d) || (length > 0 && Math.hypot(start[0] - end[0], start[1] - end[1]) < 0.1)) {
    pts = Array.from({ length: POINTS }, (_, i) => at((length * i) / POINTS))
    // One winding for every filled shape, so overlapping shapes add up instead of cutting holes.
    if (area(pts) < 0) pts.reverse()
  } else {
    const half = POINTS / 2
    const there = Array.from({ length: half + 1 }, (_, i) => at((length * i) / half))
    pts = [...there, ...there.slice(1, -1).reverse()]
  }
  samples.set(d, pts)
  return pts
}

const centre = (pts: Point[]): Point => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length]
const span = (pts: Point[]) => pts.reduce((s, p, i) => s + Math.hypot(p[0] - pts[(i + 1) % pts.length][0], p[1] - pts[(i + 1) % pts.length][1]), 0)

/** A path that has nothing to turn into shrinks to a point a little toward the middle. */
function collapse(pts: Point[]): Point[] {
  const [cx, cy] = centre(pts)
  const point: Point = [cx + (12 - cx) * 0.35, cy + (12 - cy) * 0.35]
  return pts.map(() => point)
}

/** Partners by position: closest centres of a similar size pair up first. Returns index pairs; a missing side is undefined. */
function nearest(from: Point[][], to: Point[][]) {
  const candidates = from.flatMap((a, i) =>
    to.map((b, j) => {
      const [ax, ay] = centre(a)
      const [bx, by] = centre(b)
      return { i, j, cost: (ax - bx) ** 2 + (ay - by) ** 2 + ((span(a) - span(b)) / 4) ** 2 }
    }),
  )
  candidates.sort((x, y) => x.cost - y.cost)
  const partnerOf = new Map<number, number>()
  const taken = new Set<number>()
  for (const { i, j } of candidates) {
    if (partnerOf.has(i) || taken.has(j)) continue
    partnerOf.set(i, j)
    taken.add(j)
  }
  return [
    ...from.map((_, i) => [i, partnerOf.get(i)] as Pair),
    ...to.flatMap((_, j) => (taken.has(j) ? [] : [[undefined, j] as Pair])),
  ]
}

type Pair = [number | undefined, number | undefined]

/** Rotates (and, for lines, reverses) `b` so each point travels as short a way as possible. */
function align(a: Point[], b: Point[]): [Point[], Point[]] {
  const options: [Point[], Point[]][] = [[a, b]]
  if (flat(b)) options.push([a, [...b].reverse()])
  else if (flat(a)) options.push([[...a].reverse(), b])
  let best: [Point[], Point[]] = [a, b]
  let bestCost = Infinity
  for (const [pa, pb] of options) {
    for (let shift = 0; shift < POINTS; shift++) {
      let cost = 0
      for (let i = 0; i < POINTS && cost < bestCost; i++) {
        const q = pb[(i + shift) % POINTS]
        cost += (pa[i][0] - q[0]) ** 2 + (pa[i][1] - q[1]) ** 2
      }
      if (cost < bestCost) {
        bestCost = cost
        best = [pa, pb.map((_, i) => pb[(i + shift) % POINTS])]
      }
    }
  }
  return best
}

/* ───────── Looks ───────── */

/** A line has no area: it was walked there and back. */
const flat = (pts: Point[]) => Math.abs(area(pts)) < 0.01

/**
 * How a part is drawn, as weights from 0 to 1 so one look can blend into another: filled, drawn as
 * a line, its outline cut out of the filled shapes, cut out whole (a hole), cleared around (a halo),
 * or filled on top of the rest (a badge, like a clipboard's clip).
 */
interface Look {
  fill: number
  line: number
  cut: number
  hole: number
  halo: number
  badge: number
}

const HIDDEN: Look = { fill: 0, line: 0, cut: 0, hole: 0, halo: 0, badge: 0 }

/**
 * A cut-out shape keeps its own filled middle only if that middle is at least this wide once its
 * outline is cut (in units). A smaller one is cut out whole, so it reads as one hole rather than a
 * ring around a speck: a contact card's head, a small window.
 */
const MIDDLE = 3

/** Roughly how wide a closed shape is: twice its area over its perimeter, which is a circle's diameter. */
const breadth = (pts: Point[]) => (4 * Math.abs(area(pts))) / span(pts)

/**
 * A doorway: a line from the edge of a filled shape that comes back to the edge close by, like a
 * house's door. Cut out, it leaves a sliver standing in a notch, so the soft look leaves it out.
 * Big openings stay (a warehouse's loading bay), since the icon is about them.
 */
function isDoorway(line: Point[], host: Point[], hostArea: number) {
  const half = POINTS / 2
  const [start, end] = [line[0], line[half]]
  // Its ends reach the edge, or stop just short of it.
  if (!closeTo(host, start, 2) || !closeTo(host, end, 2)) return false
  const length = span(line) / 2
  const gap = Math.hypot(start[0] - end[0], start[1] - end[1])
  // The line, closed along the edge between its ends, is the doorway.
  const opening = Math.abs(area(line.slice(0, half + 1)))
  return gap < 0.6 * length && opening < 0.25 * hostArea
}

function contains(poly: Point[], [x, y]: Point) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

function closeTo(poly: Point[], [x, y]: Point, tolerance: number) {
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j]
    const [bx, by] = poly[i]
    const dx = bx - ax
    const dy = by - ay
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    if (Math.hypot(x - ax - t * dx, y - ay - t * dy) < tolerance) return true
  }
  return false
}

type Box = [number, number, number, number]
const box = (pts: Point[]): Box =>
  pts.reduce<Box>(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity])
const overlaps = (a: Box, b: Box) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]

/**
 * The look of each part of one icon. In soft, closed shapes fill. A part lying inside a filled
 * shape is cut out of it instead (whole, if it's small), unless it's a doorway, which is left out;
 * a line that only partly enters one is drawn with a gap around it, and so is a closed shape that
 * sits across its edge.
 */
function looksFor(parts: Point[][], variant: SoftIconVariant): Look[] {
  if (variant === 'line') return parts.map(() => ({ ...HIDDEN, line: 1 }))
  const closed = parts.map((p) => !flat(p))
  const areas = parts.map((p) => Math.abs(area(p)))
  const boxes = parts.map(box)
  // Share of part i inside closed part j: counting its edge (to tell what lies within it), and not (to tell what crosses it).
  const within = (i: number, j: number) => {
    if (!overlaps(boxes[i], boxes[j])) return { loose: 0, strict: 0 }
    let loose = 0
    let strict = 0
    for (let k = 0; k < POINTS; k += 2) {
      const p = parts[i][k]
      const inside = contains(parts[j], p)
      const edge = closeTo(parts[j], p, 0.6)
      if (inside || edge) loose++
      if (inside && !edge) strict++
    }
    return { loose: loose / (POINTS / 2), strict: strict / (POINTS / 2) }
  }
  // Where each part sits: how much of it lies within a bigger filled shape (and which one), and how much runs inside one.
  const places = parts.map((_, i) => {
    let lies = 0
    let crosses = 0
    let host = -1
    // The most a closed part crosses into a shape of about its own size (an atom's other orbit).
    let peer = 0
    parts.forEach((_, j) => {
      if (j === i || !closed[j]) return
      if (areas[j] <= areas[i]) {
        if (closed[i] && areas[j] >= 0.6 * areas[i]) peer = Math.max(peer, within(i, j).strict)
        return
      }
      const w = within(i, j)
      if (w.loose > lies) {
        lies = w.loose
        host = j
      }
      crosses = Math.max(crosses, w.strict)
      if (closed[i] && areas[i] >= 0.6 * areas[j]) peer = Math.max(peer, w.strict)
    })
    return { lies, crosses, host, peer }
  })
  return parts.map((part, i) => {
    const { lies, crosses, host, peer } = places[i]
    if (lies >= 0.97) {
      // A line that mostly runs along the shape's edge is drawn, and blends into it: cut, it would leave a ghost of an outline.
      if (!closed[i] && crosses < 0.5) return { ...HIDDEN, line: 1 }
      if (!closed[i]) return isDoorway(part, parts[host], areas[host]) ? HIDDEN : { ...HIDDEN, cut: 1 }
      return { ...HIDDEN, cut: 1, hole: breadth(part) - CUT < MIDDLE ? 1 : 0 }
    }
    if (closed[i]) {
      // Across a bigger shape's edge, with nothing cut out of it: set apart by a gap, like a clipboard's
      // clip or a truck's wheels. Shapes that only meet edge to edge (the halves of a play button) merge.
      // Shapes of about the same size that cross (an atom's orbits) both fill; the soft look at rest
      // cuts the lines between them, so each piece stands apart.
      const holds = places.some((p, k) => p.host === i && p.lies >= 0.97 && k !== i)
      return crosses >= 0.15 && !holds && peer < 0.15 ? { ...HIDDEN, badge: 1, halo: 1 } : { ...HIDDEN, fill: 1 }
    }
    // A line that only touches a shape's edge (a lock's shackle) is left alone; one that runs into it (a slash) gets its gap.
    if (crosses >= 0.15) return { ...HIDDEN, line: 1, halo: 1 }
    return { ...HIDDEN, line: 1 }
  })
}

/* ───────── Frames ───────── */

/** One part of the icon, blended from `a` to `b`, with its look at each end. A side it doesn't exist on hides it, so it shrinks to nothing. */
interface Part {
  a: Point[]
  b: Point[]
  lookA: Look
  lookB: Look
}

const parts = new WeakMap<SoftIconShape, Map<string, Part[]>>()

function partsFor(icon: SoftIconShape, from: SoftIconVariant, to: SoftIconVariant) {
  let byLook = parts.get(icon)
  if (!byLook) parts.set(icon, (byLook = new Map()))
  const key = `${from}>${to}`
  let list = byLook.get(key)
  if (!list) {
    const a = icon.from.flatMap(split).map(sample)
    const b = icon.to.flatMap(split).map(sample)
    const looksA = looksFor(a, from)
    const looksB = looksFor(b, to)
    const pairs: Pair[] =
      icon.match === 'nearest'
        ? nearest(a, b)
        : Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [i < a.length ? i : undefined, i < b.length ? i : undefined])
    list = pairs.map(([i, j]) => {
      const pa = i === undefined ? undefined : a[i]
      const pb = j === undefined ? undefined : b[j]
      const [ma, mb] = align(pa ?? collapse(pb!), pb ?? collapse(pa!))
      return { a: ma, b: mb, lookA: i === undefined ? HIDDEN : looksA[i], lookB: j === undefined ? HIDDEN : looksB[j] }
    })
    byLook.set(key, list)
  }
  return list
}

/** Each part at `t`: 0 is `from`, 1 is `to`. A spring may carry the shapes a little past either; the looks stay in between. */
function frameAt(icon: SoftIconShape, from: SoftIconVariant, to: SoftIconVariant, t: number): { d: string; look: Look }[] {
  const k = Math.min(1, Math.max(0, t))
  const mix = (a: number, b: number) => a + (b - a) * k
  return partsFor(icon, from, to).map(({ a, b, lookA, lookB }) => ({
    d: a.map(([x, y], i) => `${i ? 'L' : 'M'}${(x + (b[i][0] - x) * t).toFixed(2)} ${(y + (b[i][1] - y) * t).toFixed(2)}`).join('') + 'Z',
    look: {
      fill: mix(lookA.fill, lookB.fill),
      line: mix(lookA.line, lookB.line),
      cut: mix(lookA.cut, lookB.cut),
      hole: mix(lookA.hole, lookB.hole),
      halo: mix(lookA.halo, lookB.halo),
      badge: mix(lookA.badge, lookB.badge),
    },
  }))
}

/** Stroke widths for one part: its filled outline, its line (or a badge's outline), and what it clears from the filled shapes. */
const widths = (look: Look, stroke: number) => ({
  fill: look.fill * stroke,
  line: (look.line + look.badge) * stroke,
  cut: look.cut * CUT + look.halo * (stroke + 2 * GAP),
})

/* ───────── At rest ───────── */

/** One part of an icon at rest: its own path, as drawn, with its look. */
interface RestPart {
  d: string
  look: Look
}

const rested = new Map<string, RestPart[]>()

/**
 * An icon's parts at rest in one look: its own paths, split at each move, so they stay as short and
 * smooth as they were drawn. Only a morph needs the evenly sampled outlines that blend into each other.
 */
function partsAtRest(paths: string[], variant: SoftIconVariant): RestPart[] {
  // Lines need no measuring: each path is drawn as it is.
  if (variant === 'line') return paths.map((d) => ({ d, look: { ...HIDDEN, line: 1 } }))
  const key = `${variant}:${paths.join('|')}`
  let list = rested.get(key)
  if (!list) {
    const parts = paths.flatMap(split)
    const looks = looksFor(parts.map(sample), variant)
    list = parts.map((d, i) => ({ d, look: looks[i] }))
    rested.set(key, list)
  }
  return list
}

/**
 * An icon's soft look at rest as one filled path: the solid pieces, each set apart and rounded off
 * (see solid.ts). Undefined on a server render, where the masked drawing stands in.
 */
function solidAtRest(paths: string[]): string | undefined {
  const fills: SolidLayer[] = []
  const cuts: SolidLayer[] = []
  const lines: SolidLayer[] = []
  for (const { d, look } of partsAtRest(paths, 'soft')) {
    const w = widths(look, STROKE.soft)
    if (w.cut) cuts.push({ d, cut: w.cut, hole: look.hole > 0 })
    if (look.fill) fills.push({ d, fill: w.fill })
    if (look.badge) lines.push({ d, line: w.line, badge: true })
    else if (look.line) lines.push({ d, line: w.line })
  }
  return solidPath(paths.join('|'), fills, cuts, lines)
}

// A slightly bouncy spring: settles in about 400 ms, overshooting by a few percent.
const STIFFNESS = 340
const DAMPING = 22

/* ───────── Plain SVG ───────── */

export interface SoftIconSvgOptions {
  variant?: SoftIconVariant
  /** Width and height in px. Default 24. */
  size?: number
  /** Names the soft look's cut-outs (an SVG mask). Give each icon on a page its own. */
  id?: string
}

/**
 * One state of an icon as plain SVG markup, to paste into a page or a design tool: no script and
 * no morph, just the drawing in its look, drawn in currentColor. Its own paths are kept as they
 * are, so the markup stays short and editable.
 */
export function softIconSvg(paths: string[], { variant = 'soft', size = 24, id = 'soft-icon' }: SoftIconSvgOptions = {}): string {
  const head = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${STROKE[variant]}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`
  const path = (d: string, attrs = '') => `<path d="${d}"${attrs}/>`
  if (variant === 'line') return [head, ...paths.map((d) => `  ${path(d)}`), '</svg>'].join('\n')
  // Soft: one clean path, its pieces set apart and rounded off. The masked drawing below stands in
  // where there's no document to draw it in.
  const solid = solidAtRest(paths)
  if (solid !== undefined)
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">`,
      `  <path d="${solid}"/>`,
      '</svg>',
    ].join('\n')

  const cuts: string[] = []
  const fills: string[] = []
  const lines: string[] = []
  partsAtRest(paths, 'soft').forEach(({ d, look }) => {
    const w = widths(look, STROKE.soft)
    if (w.cut) cuts.push(path(d, ` fill="${look.hole ? '#000' : 'none'}" stroke="#000" stroke-width="${w.cut}"`))
    if (look.fill) fills.push(path(d, ' fill="currentColor"'))
    // Badges and lines go on top of the cut-outs; doorways and other left-out parts go nowhere.
    if (look.badge) lines.push(path(d, ' fill="currentColor"'))
    else if (look.line) lines.push(path(d))
  })
  const body = cuts.length
    ? [
        // White keeps, black cuts.
        `  <mask id="${id}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">`,
        '    <rect x="-4" y="-4" width="32" height="32" fill="#fff" stroke="none"/>',
        ...cuts.map((c) => `    ${c}`),
        '  </mask>',
        `  <g mask="url(#${id})">`,
        ...fills.map((f) => `    ${f}`),
        '  </g>',
      ]
    : fills.map((f) => `  ${f}`)
  return [head, ...body, ...lines.map((l) => `  ${l}`), '</svg>'].join('\n')
}

/* ───────── Glyph ───────── */

/** One icon that stays as it is: both states the same paths. */
export const glyph = (...paths: string[]): SoftIconShape => ({ from: paths, to: paths })

export interface SoftGlyphProps extends Omit<ComponentProps<'svg'>, 'children'> {
  /** The shape to draw: a pair from `softIcons`, your own pair, or one icon made with `glyph(...)`. */
  icon: SoftIconShape
  /** Shows `to` when true, `from` when false, morphing between them on a spring. */
  on?: boolean
  /** soft: filled shapes, with cut-outs where parts sit inside them. line: outlines, like Lucide. */
  variant?: SoftIconVariant
  /**
   * The look while on, if not `variant`. With `from` and `to` the same icon, this alone is the
   * change: an outline that fills in, like a star or a bookmark.
   */
  onVariant?: SoftIconVariant
  /** Width and height in px. Leave it out to size it with className. */
  size?: number
}

/**
 * The drawing on its own, without a button: for icons inside your own buttons, links and labels.
 * Decorative by default (aria-hidden); the control around it carries the name.
 */
export function SoftGlyph({ icon, on = false, variant = 'soft', onVariant = variant, size, className, ...props }: SoftGlyphProps) {
  const svg = useRef<SVGSVGElement>(null)
  const maskId = `soft-icon-${useId().replace(/[^\w-]/g, '')}`
  // Where the morph is (0 off, 1 on) and how fast it is moving, kept across renders.
  const spring = useRef({ t: on ? 1 : 0, v: 0, frame: 0, key: '' })
  // True only while the morph plays. At rest the icon is drawn from its own paths, a few short ones;
  // the morph's evenly sampled outlines, three per part, are built only for as long as it moves.
  const [moving, setMoving] = useState(false)
  const key = `${variant}>${onVariant}:${icon.from.join()}|${icon.to.join()}`
  // Lines and outlines are as thick as the look they're in; mid-morph, somewhere between.
  const strokeAt = (t: number) => STROKE[variant] + (STROKE[onVariant] - STROKE[variant]) * Math.min(1, Math.max(0, t))

  // A layout effect, so the morph's paths are in place before the frame that first moves them.
  useLayoutEffect(() => {
    const sp = spring.current
    const target = on ? 1 : 0
    // Drawn straight onto the paths each frame, without re-rendering. Each part has three paths:
    // what it cuts from the filled shapes (in the mask), its fill, and its line or badge on top.
    const draw = () => {
      const paths = svg.current?.querySelectorAll('path')
      const frame = frameAt(icon, variant, onVariant, sp.t)
      if (!paths || paths.length !== 3 * frame.length) return
      const stroke = strokeAt(sp.t)
      frame.forEach(({ d, look }, i) => {
        const w = widths(look, stroke)
        const [cut, fill, line] = [paths[i], paths[frame.length + i], paths[2 * frame.length + i]]
        cut?.setAttribute('d', d)
        cut?.setAttribute('fill-opacity', String(look.hole))
        cut?.setAttribute('stroke-width', String(w.cut))
        fill?.setAttribute('d', d)
        fill?.setAttribute('fill-opacity', String(look.fill))
        fill?.setAttribute('stroke-width', String(w.fill))
        line?.setAttribute('d', d)
        line?.setAttribute('fill-opacity', String(look.badge))
        line?.setAttribute('stroke-width', String(w.line))
      })
    }
    // A new icon or look, or no motion wanted: jump straight there, drawn at rest.
    if (sp.key !== '' && (sp.key !== key || prefersReducedMotion())) {
      cancelAnimationFrame(sp.frame)
      Object.assign(sp, { t: target, v: 0, key })
      setMoving(false)
      return
    }
    sp.key = key
    if (sp.t === target && sp.v === 0) return

    setMoving(true)
    svg.current?.animate([{ scale: 0.86 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' })
    cancelAnimationFrame(sp.frame)
    let last = performance.now()
    const step = (now: number) => {
      // Small fixed steps keep the spring steady however long a frame takes.
      let dt = Math.min((now - last) / 1000, 0.05)
      last = now
      while (dt > 0) {
        const h = Math.min(dt, 1 / 240)
        sp.v += (STIFFNESS * (target - sp.t) - DAMPING * sp.v) * h
        sp.t += sp.v * h
        dt -= h
      }
      if (Math.abs(target - sp.t) < 0.001 && Math.abs(sp.v) < 0.01) {
        // Settled: back to the light drawing, at the end it came to.
        sp.t = target
        sp.v = 0
        setMoving(false)
        return
      }
      sp.frame = requestAnimationFrame(step)
      draw()
    }
    sp.frame = requestAnimationFrame(step)
    // `key` covers the icon and both looks, which is all strokeAt and frameAt read.
  }, [on, key])

  useEffect(() => () => cancelAnimationFrame(spring.current.frame), [])

  const round = { strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  const svgProps = {
    ref: svg,
    'aria-hidden': true,
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    className: cn('shrink-0 overflow-visible', className),
    ...props,
  }

  if (!moving) {
    // At rest: each part once, in the one place it shows. Parts left out of the look draw nothing.
    const look = on ? onVariant : variant
    const stroke = STROKE[look]
    const paths = on ? icon.to : icon.from
    // Soft: one clean path, its pieces set apart and rounded off.
    const solid = look === 'soft' ? solidAtRest(paths) : undefined
    if (solid !== undefined)
      return (
        <svg {...svgProps}>
          <path d={solid} fill="currentColor" />
        </svg>
      )
    const parts = partsAtRest(paths, look)
    const cuts = parts.filter((p) => widths(p.look, stroke).cut > 0)
    const fills = parts.filter((p) => p.look.fill > 0)
    const lines = parts.filter((p) => p.look.line + p.look.badge > 0)
    return (
      <svg {...svgProps}>
        {cuts.length > 0 && (
          // White keeps, black cuts.
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
            <rect x="-4" y="-4" width="32" height="32" fill="white" />
            {cuts.map(({ d, look }, i) => (
              <path key={i} d={d} fill="black" fillOpacity={look.hole} stroke="black" strokeWidth={widths(look, stroke).cut} {...round} />
            ))}
          </mask>
        )}
        {fills.length > 0 && (
          <g mask={cuts.length > 0 ? `url(#${maskId})` : undefined}>
            {fills.map(({ d }, i) => (
              <path key={i} d={d} fill="currentColor" stroke="currentColor" strokeWidth={stroke} {...round} />
            ))}
          </g>
        )}
        {lines.map(({ d, look }, i) => (
          <path key={i} d={d} fill={look.badge ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={stroke} {...round} />
        ))}
      </svg>
    )
  }

  const frame = frameAt(icon, variant, onVariant, spring.current.t)
  const stroke = strokeAt(spring.current.t)

  return (
    <svg {...svgProps}>
      {/* White keeps, black cuts: parts inside a filled shape, and the gap around a line or badge that crosses one. */}
      <mask id={maskId} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
        <rect x="-4" y="-4" width="32" height="32" fill="white" />
        {frame.map(({ d, look }, i) => (
          <path key={i} d={d} fill="black" fillOpacity={look.hole} stroke="black" strokeWidth={widths(look, stroke).cut} {...round} />
        ))}
      </mask>
      <g mask={`url(#${maskId})`}>
        {frame.map(({ d, look }, i) => (
          <path key={i} d={d} fill="currentColor" fillOpacity={look.fill} stroke="currentColor" strokeWidth={widths(look, stroke).fill} {...round} />
        ))}
      </g>
      <g>
        {frame.map(({ d, look }, i) => (
          <path key={i} d={d} fill="currentColor" fillOpacity={look.badge} stroke="currentColor" strokeWidth={widths(look, stroke).line} {...round} />
        ))}
      </g>
    </svg>
  )
}

/* ───────── Component ───────── */

const sizes = {
  sm: { button: 'size-6', icon: 'size-4' },
  md: { button: 'size-8', icon: 'size-4' },
  lg: { button: 'size-12', icon: 'size-4' },
} as const

export interface SoftIconProps extends Omit<ComponentProps<'button'>, 'children' | 'onChange'> {
  /** The two states to morph between, e.g. `softIcons.play`, or your own. */
  icon: SoftIconShape
  /** On shows `to`, off shows `from`. */
  pressed?: boolean
  defaultPressed?: boolean
  onPressedChange?: (pressed: boolean) => void
  size?: keyof typeof sizes
  /** soft: filled shapes, with cut-outs where parts sit inside them. line: outlines, like Lucide. */
  variant?: SoftIconVariant
  /**
   * The look while pressed, if not `variant`. With `from` and `to` the same icon, this alone is the
   * change: an outline that fills in when pressed, like a star or a bookmark.
   */
  pressedVariant?: SoftIconVariant
  /**
   * Plays the Squish sound as it toggles: bending up as it turns on, down and a little lower as it
   * turns off. Default true; pass false to keep it silent.
   */
  sound?: boolean
}

/**
 * An icon button that toggles between two related icons, like play and pause or lock and
 * unlock, morphing one shape into the other on a spring, with a squish you can hear.
 * Name it with `aria-label`.
 */
export function SoftIcon({
  icon,
  pressed: pressedProp,
  defaultPressed = false,
  onPressedChange,
  size = 'md',
  variant = 'soft',
  pressedVariant = variant,
  sound = true,
  disabled,
  className,
  onClick,
  ...props
}: SoftIconProps) {
  const [pressed, setPressed] = useControllableState({ value: pressedProp, defaultValue: defaultPressed, onChange: onPressedChange })
  const s = sizes[size]

  return (
    <button
      type="button"
      aria-pressed={pressed}
      data-pressed={pressed || undefined}
      disabled={disabled}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented) return
        if (sound) playSquish(pressed ? { bend: -3, pitch: -2 } : undefined, e.currentTarget)
        setPressed(!pressed)
      }}
      className={cn(
        'inline-flex shrink-0 cursor-pointer select-none items-center justify-center rounded-full text-fg',
        'transition-[background-color,scale] duration-300 ease-spring hover:bg-fill active:scale-90 active:duration-100 active:ease-glide',
        'disabled:pointer-events-none disabled:opacity-50',
        s.button,
        className,
      )}
      {...props}
    >
      <SoftGlyph icon={icon} on={pressed} variant={variant} onVariant={pressedVariant} className={s.icon} />
    </button>
  )
}
