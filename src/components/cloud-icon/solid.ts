/**
 * The soft look at rest, as one clean filled path: what the icon's lines enclosed turns solid, and
 * the lines themselves become the gaps between the solid pieces. The look is drawn on a fine grid,
 * then each piece is rounded off: anything thinner than a round brush can paint (a thin sliver of
 * rim left where a cut stops just short of the edge, a sharp corner where a cut meets an edge) is
 * pared away, so every piece stands apart with soft corners, like a pebble. The outline is traced
 * back to curves, so it stays crisp at any size.
 */

type Point = [number, number]

export interface SolidLayer {
  d: string
  /** Paints: a filled shape (fill, and stroke this wide), a line, or a badge (filled and stroked). */
  fill?: number
  line?: number
  badge?: boolean
  /** Clears from what's painted so far: a stroke this wide, filled too if it's a hole. */
  cut?: number
  hole?: boolean
}

/** Grid cells per unit: enough for an icon on screen. Plain SVG for design tools asks for FINE. */
export const SCREEN = 10
/** Grid cells per unit for markup that gets zoomed in on: edges hold true far past any screen size. */
export const FINE = 40
const PAD = 2 // units of clear grid around the 24 × 24 icon
// The grid in use, set by solidPath for each drawing.
let S = SCREEN
let N = (24 + 2 * PAD) * S
/** How round each piece's corners are, in units. Anything narrower than twice this is pared away. */
const ROUND = 0.75

/** How far the fitted curves may stray from the traced outline, in units: a fifth of a cell. */
const tolerance = () => 0.2 / S

/** Width of the gap where one filled shape's outline runs through another (the soft look's cut). */
const CUT = 2

let grid: CanvasRenderingContext2D | null = null
let scratch: CanvasRenderingContext2D | null = null

/** A cleared grid, set up to draw in icon units. */
function canvas(which: 'grid' | 'scratch') {
  let g = which === 'grid' ? grid : scratch
  if (!g || g.canvas.width !== N) {
    const el = document.createElement('canvas')
    el.width = el.height = N
    g = el.getContext('2d', { willReadFrequently: true })!
    if (which === 'grid') grid = g
    else scratch = g
  }
  g.globalCompositeOperation = 'source-over'
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, N, N)
  g.setTransform(S, 0, 0, S, PAD * S, PAD * S)
  g.lineCap = g.lineJoin = 'round'
  g.fillStyle = g.strokeStyle = '#000'
  return g
}

/** The cells inside a shape's own outline. */
function interior(d: string) {
  const g = canvas('scratch')
  g.fill(new Path2D(d))
  const { data } = g.getImageData(0, 0, N, N)
  const cells = new Uint8Array(N * N)
  let count = 0
  for (let i = 0; i < cells.length; i++) count += cells[i] = data[4 * i + 3] >= 128 ? 1 : 0
  return { cells, count }
}

/**
 * Filled shapes that cross each other, neither holding the other: an atom's orbits, a Venn
 * diagram's rings. Filled, they'd merge into one blob; inverted, the lines between them are gaps,
 * so each piece (the overlap, and what's left of each shape) stands on its own.
 */
function crossingPairs(fills: SolidLayer[]): [SolidLayer, SolidLayer][] {
  const shapes = fills.filter((f) => f.fill)
  if (shapes.length < 2) return []
  const inside = shapes.map((f) => interior(f.d))
  const pairs: [SolidLayer, SolidLayer][] = []
  shapes.forEach((a, i) =>
    shapes.forEach((b, j) => {
      if (j <= i) return
      const small = Math.min(inside[i].count, inside[j].count)
      // Much smaller shapes tucked behind a bigger one (a truck's wheel, a lock on a door) are badges, set apart by their own gap.
      if (small < 0.6 * Math.max(inside[i].count, inside[j].count)) return
      let shared = 0
      for (let k = 0; k < inside[i].cells.length; k++) shared += inside[i].cells[k] & inside[j].cells[k]
      // Shapes that only meet edge to edge share almost nothing; one inside another shares nearly all of itself.
      if (shared > 0.1 * small && shared < 0.85 * small) pairs.push([a, b])
    }),
  )
  return pairs
}

/** The look's cells, drawn in order: fills, then what they lose to cuts, then lines and badges on top. */
function paint(fills: SolidLayer[], cuts: SolidLayer[], lines: SolidLayer[]) {
  const pairs = crossingPairs(fills)
  const g = canvas('grid')
  for (const f of fills) {
    const p = new Path2D(f.d)
    g.fill(p)
    if (f.fill) {
      g.lineWidth = f.fill
      g.stroke(p)
    }
  }
  g.globalCompositeOperation = 'destination-out'
  for (const c of cuts) {
    const p = new Path2D(c.d)
    if (c.hole) g.fill(p)
    g.lineWidth = c.cut!
    g.stroke(p)
  }
  // Where shapes cross, each one's outline is cut where it runs through the other, rim and all.
  for (const [a, b] of pairs)
    for (const [line, through] of [
      [a, b],
      [b, a],
    ]) {
      const s = canvas('scratch')
      const band = new Path2D(through.d)
      s.fill(band)
      s.lineWidth = through.fill! + 1
      s.stroke(band)
      s.globalCompositeOperation = 'source-in'
      s.lineWidth = CUT
      s.stroke(new Path2D(line.d))
      g.save()
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.drawImage(s.canvas, 0, 0)
      g.restore()
    }
  g.globalCompositeOperation = 'source-over'
  for (const l of lines) {
    const p = new Path2D(l.d)
    if (l.badge) g.fill(p)
    g.lineWidth = l.line!
    g.stroke(p)
  }
  g.globalCompositeOperation = 'source-over'
  const { data } = g.getImageData(0, 0, N, N)
  const cells = new Uint8Array(N * N)
  // How much of each cell is covered, from the antialiased drawing: where its edge falls inside the cell.
  const cover = new Float32Array(N * N)
  for (let i = 0; i < cells.length; i++) {
    cover[i] = data[4 * i + 3] / 255
    cells[i] = cover[i] >= 0.5 ? 1 : 0
  }
  return { cells, cover }
}

/* ───────── Distances ───────── */

const FAR = 1e20

/** One row of the squared distance transform (Felzenszwalb and Huttenlocher): the lower envelope of parabolas. */
function envelope(f: Float64Array, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0
  v[0] = 0
  z[0] = -FAR
  z[1] = FAR
  for (let q = 1; q < N; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
    while (s <= z[k]) {
      k--
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
    }
    k++
    v[k] = q
    z[k] = s
    z[k + 1] = FAR
  }
  k = 0
  for (let q = 0; q < N; q++) {
    while (z[k + 1] < q) k++
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]
  }
}

/** Each cell's straight-line distance to the nearest cell of `to`, in cells. */
function distances(to: Uint8Array) {
  const g = new Float64Array(N * N)
  for (let i = 0; i < g.length; i++) g[i] = to[i] ? 0 : FAR
  const f = new Float64Array(N)
  const d = new Float64Array(N)
  const v = new Int32Array(N)
  const z = new Float64Array(N + 1)
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) f[y] = g[y * N + x]
    envelope(f, d, v, z)
    for (let y = 0; y < N; y++) g[y * N + x] = d[y]
  }
  const out = new Float32Array(N * N)
  for (let y = 0; y < N; y++) {
    const row = y * N
    for (let x = 0; x < N; x++) f[x] = g[row + x]
    envelope(f, d, v, z)
    for (let x = 0; x < N; x++) out[row + x] = Math.sqrt(d[x])
  }
  return out
}

/* ───────── Outline ───────── */

/**
 * Where `level` is above zero, traced as rings (marching squares), each crossing placed along its
 * cell's side by how far the level is from zero at either end, so the outline runs smooth between
 * cells. Each ring runs with the solid side on its right, so outer edges wind one way and holes the other.
 */
function trace(level: Float32Array): Point[][] {
  const next = new Map<number, number>()
  const at = new Map<number, Point>()
  // Corner k of a cell, clockwise from the top left; side k runs from corner k to corner k + 1.
  const CORNER: Point[] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]
  for (let y = 0; y < N - 1; y++)
    for (let x = 0; x < N - 1; x++) {
      // Most cells are all in or all out: skip them before building anything.
      const a = level[y * N + x] > 0
      if (a === level[y * N + x + 1] > 0 && a === level[(y + 1) * N + x] > 0 && a === level[(y + 1) * N + x + 1] > 0) continue
      const i = y * N + x
      const v = [level[i], level[i + 1], level[i + N + 1], level[i + N]]
      const c = [v[0] > 0 ? 1 : 0, v[1] > 0 ? 1 : 0, v[2] > 0 ? 1 : 0, v[3] > 0 ? 1 : 0]
      const count = c[0] + c[1] + c[2] + c[3]
      if (count === 0 || count === 4) continue
      // A side's crossing: its key is the side's middle, shared with the cell next door.
      const cross = (k: number) => {
        const [ax, ay] = CORNER[k]
        const [bx, by] = CORNER[(k + 1) % 4]
        const t = v[k] / (v[k] - v[(k + 1) % 4])
        const key = Math.round(2 * (y + (ay + by) / 2)) * (2 * N + 2) + Math.round(2 * (x + (ax + bx) / 2))
        if (!at.has(key)) at.set(key, [x + ax + (bx - ax) * t, y + ay + (by - ay) * t])
        return key
      }
      // Runs of solid corners, clockwise. Diagonal pairs stay apart, as two runs of one.
      for (let k = 0; k < 4; k++) {
        if (!c[k] || c[(k + 3) % 4]) continue
        let last = k
        while (c[(last + 1) % 4] && (last + 1) % 4 !== k) last = (last + 1) % 4
        next.set(cross(last), cross((k + 3) % 4))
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
    // Cells are centred half a cell in; then to icon units.
    if (ring.length > 2) out.push(ring.map(([x, y]) => [(x + 0.5) / S - PAD, (y + 0.5) / S - PAD]))
  }
  return out
}

/* ───────── Curves ───────── */

type Bezier = [Point, Point, Point, Point]

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
const plus = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]]
const times = (a: Point, s: number): Point => [a[0] * s, a[1] * s]
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1]
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const unit = (a: Point): Point => {
  const l = Math.hypot(a[0], a[1]) || 1
  return [a[0] / l, a[1] / l]
}

const at = (b: Bezier, t: number): Point => {
  const s = 1 - t
  const [k0, k1, k2, k3] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]
  return [k0 * b[0][0] + k1 * b[1][0] + k2 * b[2][0] + k3 * b[3][0], k0 * b[0][1] + k1 * b[1][1] + k2 * b[2][1] + k3 * b[3][1]]
}

/** Where along a curve each point sits, by distance walked. */
function byLength(pts: Point[]) {
  const u = [0]
  for (let i = 1; i < pts.length; i++) u.push(u[i - 1] + gap(pts[i], pts[i - 1]))
  const total = u[u.length - 1] || 1
  return u.map((v) => v / total)
}

/** The curve through the first and last points, leaving and arriving along the given tangents, closest to the rest (least squares). */
function bestCurve(pts: Point[], u: number[], t1: Point, t2: Point): Bezier {
  const p0 = pts[0]
  const p3 = pts[pts.length - 1]
  let c00 = 0
  let c01 = 0
  let c11 = 0
  let x0 = 0
  let x1 = 0
  u.forEach((t, i) => {
    const s = 1 - t
    const a1 = times(t1, 3 * s * s * t)
    const a2 = times(t2, 3 * s * t * t)
    c00 += dot(a1, a1)
    c01 += dot(a1, a2)
    c11 += dot(a2, a2)
    const rest = minus(pts[i], plus(times(p0, s * s * s + 3 * s * s * t), times(p3, t * t * t + 3 * s * t * t)))
    x0 += dot(a1, rest)
    x1 += dot(a2, rest)
  })
  const det = c00 * c11 - c01 * c01
  let l1 = det ? (x0 * c11 - x1 * c01) / det : 0
  let l2 = det ? (c00 * x1 - c01 * x0) / det : 0
  const span = gap(p0, p3)
  // Handles that come out backwards or vanishingly short: fall back to a third of the span.
  if (l1 < 1e-3 * span || l2 < 1e-3 * span) l1 = l2 = span / 3
  return [p0, plus(p0, times(t1, l1)), plus(p3, times(t2, l2)), p3]
}

/** Nudges each point's place along the curve to the nearest spot on it (one Newton step). */
function refine(b: Bezier, pts: Point[], u: number[]) {
  const d1: Point[] = [times(minus(b[1], b[0]), 3), times(minus(b[2], b[1]), 3), times(minus(b[3], b[2]), 3)]
  const d2: Point[] = [times(minus(d1[1], d1[0]), 2), times(minus(d1[2], d1[1]), 2)]
  const quad = (c: Point[], t: number): Point => {
    const s = 1 - t
    return [s * s * c[0][0] + 2 * s * t * c[1][0] + t * t * c[2][0], s * s * c[0][1] + 2 * s * t * c[1][1] + t * t * c[2][1]]
  }
  const line = (c: Point[], t: number): Point => plus(times(c[0], 1 - t), times(c[1], t))
  return u.map((t, i) => {
    const off = minus(at(b, t), pts[i])
    const v1 = quad(d1, t)
    const v2 = line(d2, t)
    const den = dot(v1, v1) + dot(off, v2)
    return den ? Math.min(1, Math.max(0, t - dot(off, v1) / den)) : t
  })
}

/** How far the points stray from the curve at most, and which one strays furthest. */
function worst(b: Bezier, pts: Point[], u: number[]): [number, number] {
  let far = 0
  let index = Math.floor(pts.length / 2)
  for (let i = 1; i < pts.length - 1; i++) {
    const d = gap(at(b, u[i]), pts[i])
    if (d > far) {
      far = d
      index = i
    }
  }
  return [far, index]
}

/**
 * The fewest curves that follow the points within `tolerance`, leaving along `t1` and arriving along
 * `t2` (pointing back), so neighbouring runs meet without a kink (Schneider's fitting).
 */
function fit(pts: Point[], t1: Point, t2: Point, tolerance: number, out: Bezier[]) {
  const p0 = pts[0]
  const p3 = pts[pts.length - 1]
  if (pts.length < 3) {
    const third = gap(p0, p3) / 3
    out.push([p0, plus(p0, times(t1, third)), plus(p3, times(t2, third)), p3])
    return
  }
  let u = byLength(pts)
  let b = bestCurve(pts, u, t1, t2)
  let [far, split] = worst(b, pts, u)
  for (let i = 0; i < 8 && far > tolerance && far < 4 * tolerance; i++) {
    u = refine(b, pts, u)
    b = bestCurve(pts, u, t1, t2)
    ;[far, split] = worst(b, pts, u)
  }
  if (far <= tolerance) {
    out.push(b)
    return
  }
  split = Math.min(pts.length - 2, Math.max(1, split))
  // The tangent through the split, judged from points a little way off either side: the nearest
  // ones sit so close that the trace's own jitter would tip it.
  let back = split - 1
  while (back > 0 && gap(pts[back], pts[split]) < REACH / 4) back--
  let ahead = split + 1
  while (ahead < pts.length - 1 && gap(pts[ahead], pts[split]) < REACH / 4) ahead++
  const through = unit(minus(pts[back], pts[ahead]))
  fit(pts.slice(0, split + 1), t1, through, tolerance, out)
  fit(pts.slice(split), times(through, -1), t2, tolerance, out)
}

/** How sharply an outline has to turn to stay a corner, rather than be smoothed over. */
const CORNER = (55 * Math.PI) / 180
/** How far either side of a point to look when judging the turn there, in units. */
const REACH = 0.2

/**
 * A traced ring as a smooth closed path: real corners stay sharp (where a cut meets an edge, the
 * inside of a plus), and everything between them is fitted with as few curves as hold the line.
 */
function curve(traced: Point[], tolerance: number) {
  const n = traced.length
  let ring = traced
  // The point `reach` away from i, walking back (-1) or forward (+1).
  const away = (i: number, step: number, reach = REACH) => {
    let j = i
    for (let k = 0; k < n / 3; k++) {
      j = (j + step + n) % n
      if (gap(ring[i], ring[j]) >= reach) break
    }
    return j
  }
  const turn = ring.map((p, i) => {
    const a = minus(p, ring[away(i, -1)])
    const b = minus(ring[away(i, 1)], p)
    return Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b)))))
  })
  // The sharpest point of each run of sharp turns.
  const corners: number[] = []
  for (let i = 0; i < n; i++) {
    if (turn[i] < CORNER) continue
    let peak = true
    for (let j = away(i, -1); j !== away(i, 1) && peak; j = (j + 1) % n) if (j !== i && (turn[j] > turn[i] || (turn[j] === turn[i] && j < i))) peak = false
    if (peak) corners.push(i)
  }
  // The trace jitters by a sliver of a cell, more than the fit should follow: even it out along
  // the outline, a cell and a half either way, never across a corner.
  const isCorner = new Uint8Array(n)
  for (const i of corners) isCorner[i] = 1
  const reach = 1.5 / S
  ring = traced.map((p, i) => {
    if (isCorner[i]) return p
    // As many points either side as stay within reach without passing a corner: the same count both ways, so curves don't drift.
    const side = (step: number) => {
      let count = 0
      let walked = 0
      for (let j = i; count < n / 4; count++) {
        const k = (j + step + n) % n
        walked += gap(traced[j], traced[k])
        if (walked > reach || isCorner[k]) break
        j = k
      }
      return count
    }
    const m = Math.min(side(-1), side(1))
    let x = 0
    let y = 0
    let total = 0
    for (let k = -m; k <= m; k++) {
      const w = m + 1 - Math.abs(k)
      const [px, py] = traced[(i + k + n) % n]
      x += w * px
      y += w * py
      total += w
    }
    return [x / total, y / total]
  })
  // With no corners, split the ring at two far points and keep the tangent through each.
  const smooth = corners.length === 0
  if (smooth) {
    let far = 0
    ring.forEach((p, i) => {
      if (gap(p, ring[0]) > gap(ring[far], ring[0])) far = i
    })
    corners.push(0, far)
  }
  const along = (i: number) => unit(minus(ring[away(i, 1, REACH / 2)], ring[away(i, -1, REACH / 2)]))
  // Leaving a corner: the line a little way out, past where the antialiasing softens the corner itself.
  const leaving = (i: number, step: number): Point => unit(minus(ring[away(i, step, 1.5 * REACH)], ring[away(i, step, REACH / 2)]))
  // Each corner sits where its two edges meet, sharp, rather than where the trace rounded it.
  const tip = new Map<number, Point>()
  if (!smooth)
    for (const i of corners) {
      const a = ring[away(i, -1, REACH / 2)]
      const b = ring[away(i, 1, REACH / 2)]
      const da = leaving(i, -1)
      const db = leaving(i, 1)
      const cross = da[0] * db[1] - da[1] * db[0]
      if (Math.abs(cross) < 1e-6) continue
      const k = ((b[0] - a[0]) * db[1] - (b[1] - a[1]) * db[0]) / cross
      const meet = plus(a, times(da, k))
      if (gap(meet, ring[i]) < REACH / 2) tip.set(i, meet)
    }
  const curves: Bezier[] = []
  corners.forEach((start, c) => {
    const end = corners[(c + 1) % corners.length]
    const pts: Point[] = []
    for (let i = start; ; i = (i + 1) % n) {
      pts.push(ring[i])
      if (i === end && pts.length > 1) break
    }
    if (!smooth) {
      // The softened points right at either corner give way to the sharp tips.
      const first = tip.get(start) ?? pts[0]
      const last = tip.get(end) ?? pts[pts.length - 1]
      const inner = pts.slice(1, -1).filter((p) => gap(p, first) > REACH / 2 && gap(p, last) > REACH / 2)
      pts.splice(0, pts.length, first, ...inner, last)
    }
    const t1 = smooth ? along(start) : leaving(start, 1)
    const t2 = smooth ? times(along(end), -1) : leaving(end, -1)
    fit(pts, t1, t2, tolerance, curves)
  })
  const fmt = (p: Point) => `${+p[0].toFixed(3)} ${+p[1].toFixed(3)}`
  // A curve whose handles lie along its chord is a straight line.
  const straight = ([p0, c1, c2, p3]: Bezier) => {
    const dir = unit(minus(p3, p0))
    const len = gap(p0, p3)
    return [c1, c2].every((c) => {
      const v = minus(c, p0)
      const along = dot(v, dir)
      return Math.abs(v[0] * dir[1] - v[1] * dir[0]) < 0.004 && along >= 0 && along <= len
    })
  }
  let d = `M${fmt(curves[0][0])}`
  curves.forEach((b, i) => {
    if (!straight(b)) {
      d += `C${fmt(b[1])} ${fmt(b[2])} ${fmt(b[3])}`
      return
    }
    // A straight run carries on into the next one when they head the same way: one line, not several.
    const next = curves[i + 1]
    if (next && straight(next) && Math.abs(dot(unit(minus(b[3], b[0])), unit(minus(next[3], next[0]))) - 1) < 1e-4) return
    d += `L${fmt(b[3])}`
  })
  return `${d}Z`
}

const cache = new Map<string, string>()

/**
 * The soft look as one path, filled with the nonzero rule (holes wind the other way). Undefined
 * where there's no document to draw in (a server render), which keeps the masked drawing.
 */
export function solidPath(
  key: string,
  fills: SolidLayer[],
  cuts: SolidLayer[],
  lines: SolidLayer[],
  cells = SCREEN,
): string | undefined {
  if (typeof document === 'undefined') return undefined
  const hit = cache.get(`${cells}:${key}`)
  if (hit !== undefined) return hit
  S = cells
  N = (24 + 2 * PAD) * S
  const { cells: solid, cover } = paint(fills, cuts, lines)
  // Pare away whatever a round brush of radius ROUND can't reach: shrink by it, then grow back.
  const clear = new Uint8Array(solid.length)
  for (let i = 0; i < solid.length; i++) clear[i] = solid[i] ? 0 : 1
  const toClear = distances(clear)
  const core = new Uint8Array(solid.length)
  for (let i = 0; i < solid.length; i++) core[i] = toClear[i] > ROUND * S ? 1 : 0
  const toCore = distances(core)
  // The brush only changes the drawing where it rounds a corner off or pares a sliver away. Mark
  // what it took (more than a cell deep, so the grid's own steps along a straight edge don't
  // count) and the brush's reach around that: the rounding runs out to there.
  const took = new Uint8Array(solid.length)
  let tookAny = false
  for (let i = 0; i < solid.length; i++) if ((took[i] = solid[i] && toCore[i] > ROUND * S + 1.5 ? 1 : 0)) tookAny = true
  const toTook = tookAny ? distances(took) : undefined
  // Everywhere else the edge is the drawing's own, read from its antialiasing to a fraction of a
  // cell, so straight edges stay straight and round caps stay round.
  const level = new Float32Array(solid.length)
  for (let i = 0; i < solid.length; i++) {
    const edge = cover[i] - 0.5
    level[i] = toTook && toTook[i] < 1.5 * ROUND * S ? Math.min(edge, ROUND * S + 0.5 - toCore[i]) : edge
  }
  const d = trace(level)
    .filter((r) => r.length > 2)
    .map((r) => curve(r, tolerance()))
    .join('')
  cache.set(`${cells}:${key}`, d)
  return d
}
