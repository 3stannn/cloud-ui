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

const S = 10 // grid cells per unit
const PAD = 2 // units of clear grid around the 24 × 24 icon
const N = (24 + 2 * PAD) * S
/** How round each piece's corners are, in units. Anything narrower than twice this is pared away. */
const ROUND = 0.75

/** Width of the gap where one filled shape's outline runs through another (the soft look's cut). */
const CUT = 2

let grid: CanvasRenderingContext2D | null = null
let scratch: CanvasRenderingContext2D | null = null

/** A cleared grid, set up to draw in icon units. */
function canvas(which: 'grid' | 'scratch') {
  let g = which === 'grid' ? grid : scratch
  if (!g) {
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
  for (let i = 0; i < cells.length; i++) cells[i] = data[4 * i + 3] >= 128 ? 1 : 0
  return cells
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

/** Drops points within `tolerance` of a straight line through their neighbours (Douglas–Peucker). */
function simplify(pts: Point[], tolerance: number): Point[] {
  if (pts.length < 3) return pts
  const [ax, ay] = pts[0]
  const [bx, by] = pts[pts.length - 1]
  const dx = bx - ax
  const dy = by - ay
  const len = Math.hypot(dx, dy)
  let far = 0
  let index = 0
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]
    const d = len ? Math.abs(dy * x - dx * y + bx * ay - by * ax) / len : Math.hypot(x - ax, y - ay)
    if (d > far) {
      far = d
      index = i
    }
  }
  if (far <= tolerance) return [pts[0], pts[pts.length - 1]]
  return [...simplify(pts.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(pts.slice(index), tolerance)]
}

/** A closed ring, simplified: split at its point farthest from the first, so both halves are open lines. */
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

const fmt = (n: number) => String(+n.toFixed(2))

/** A ring as a smooth closed curve: from the middle of each side to the next, bending at the corner between. */
function curve(ring: Point[]) {
  const mid = (a: Point, b: Point) => `${fmt((a[0] + b[0]) / 2)} ${fmt((a[1] + b[1]) / 2)}`
  const n = ring.length
  let d = `M${mid(ring[n - 1], ring[0])}`
  for (let i = 0; i < n; i++) d += `Q${fmt(ring[i][0])} ${fmt(ring[i][1])} ${mid(ring[i], ring[(i + 1) % n])}`
  return `${d}Z`
}

const cache = new Map<string, string>()

/**
 * The soft look as one path, filled with the nonzero rule (holes wind the other way). Undefined
 * where there's no document to draw in (a server render), which keeps the masked drawing.
 */
export function solidPath(key: string, fills: SolidLayer[], cuts: SolidLayer[], lines: SolidLayer[]): string | undefined {
  if (typeof document === 'undefined') return undefined
  const hit = cache.get(key)
  if (hit !== undefined) return hit
  const cells = paint(fills, cuts, lines)
  // Pare away whatever a round brush of radius ROUND can't reach: shrink by it, then grow back.
  const clear = new Uint8Array(cells.length)
  for (let i = 0; i < cells.length; i++) clear[i] = cells[i] ? 0 : 1
  const toClear = distances(clear)
  const core = new Uint8Array(cells.length)
  for (let i = 0; i < cells.length; i++) core[i] = toClear[i] > ROUND * S ? 1 : 0
  const toCore = distances(core)
  const level = new Float32Array(cells.length)
  for (let i = 0; i < cells.length; i++) level[i] = ROUND * S + 0.5 - toCore[i]
  const d = trace(level)
    .map((r) => simplifyRing(r, 0.025))
    .filter((r) => r.length > 2)
    .map(curve)
    .join('')
  cache.set(key, d)
  return d
}
