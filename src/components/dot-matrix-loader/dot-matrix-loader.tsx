import type { CSSProperties, ComponentProps } from 'react'
import { cn } from '@/lib/cn'
import './dot-matrix-loader.css'

const GRID = 5
const MID = (GRID - 1) / 2
const CELLS = Array.from({ length: GRID * GRID }, (_, i) => ({ row: Math.floor(i / GRID), col: i % GRID }))

// Dot and gap in px, from the size scale.
const sizes = {
  sm: { dot: 2, gap: 2 },
  md: { dot: 4, gap: 2 },
  lg: { dot: 8, gap: 4 },
} as const

/** Frames drawn per second of a turn. */
const FPS = 60

/** A CSS cubic-bezier easing, as a function of progress 0–1. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const curve = (a: number, b: number, s: number) => 3 * a * (1 - s) ** 2 * s + 3 * b * (1 - s) * s ** 2 + s ** 3
  return (x: number) => {
    let lo = 0
    let hi = 1
    for (let i = 0; i < 24; i++) {
      const s = (lo + hi) / 2
      if (curve(x1, x2, s) < x) lo = s
      else hi = s
    }
    return curve(y1, y2, (lo + hi) / 2)
  }
}
const easeOut = cubicBezier(0, 0, 0.58, 1)

/** Each dot rests dim at three-quarter size, and flares full and bright for the first 40% of its turn. */
const DIM = 0.15
const REST = 0.75
const FLARE = 0.4

/** One dot through its flare (0–1 of its turn, under FLARE): easing out from full and bright to rest. */
function flare(p: number) {
  const e = easeOut(p / FLARE)
  return { opacity: 1 - (1 - DIM) * e, scale: 1 - (1 - REST) * e }
}

const round = (n: number) => Math.round(n * 100) / 100
/** Path data for circles: many dots drawn as one shape, with no layer or node of their own. */
const circles = (dots: { x: number; y: number }[], r: number) =>
  dots.map(({ x, y }) => `M${round(x - r)} ${round(y)}a${round(r)} ${round(r)} 0 1 0 ${round(2 * r)} 0a${round(r)} ${round(r)} 0 1 0 ${round(-2 * r)} 0`).join('')

interface Drawing {
  box: number
  count: number
  /** Dots that never flare: dim, full size. */
  still: string
  /** Dots that flare, at rest: dim, three-quarter size. With reduced motion, `calm` instead. */
  resting: string
  calm: string
  /** The flares, frame after frame: one shape per step of the flare, with every dot at that step in it. */
  steps: { d: string; alpha: number }[]
}

// Drawn once per pattern and size, and shared by every loader that shows it.
const drawings = new Map<string, Drawing>()

function draw(pattern: DotMatrixPattern, size: keyof typeof sizes): Drawing {
  const key = `${pattern}:${size}`
  const cached = drawings.get(key)
  if (cached) return cached
  const { dot, gap } = sizes[size]
  const { turn, frames } = patterns[pattern]
  const box = GRID * dot + (GRID - 1) * gap
  const count = Math.round(turn * FPS)
  const centerOf = ({ row, col }: (typeof CELLS)[number]) => ({ x: col * (dot + gap) + dot / 2, y: row * (dot + gap) + dot / 2 })
  const still = CELLS.flatMap((cell, i) => (frames[i] === null ? [centerOf(cell)] : []))
  const flaring = CELLS.flatMap((cell, i) => {
    const t = frames[i]
    return t === null ? [] : [{ ...centerOf(cell), shift: Math.round(t * count) }]
  })

  const steps: Drawing['steps'] = []
  for (let j = 0; j < Math.ceil(FLARE * count); j++) {
    const { opacity, scale } = flare(j / count)
    // Drawn over the dot at rest, so this much more covers it to the flare's brightness.
    const alpha = (opacity - DIM) / (1 - DIM)
    if (alpha < 0.005) continue
    // A dot `shift` frames into the turn is at step j of its flare in frame shift + j.
    const dots = flaring.map(({ x, y, shift }) => ({ x: ((shift + j) % count) * box + x, y }))
    steps.push({ d: circles(dots, (dot / 2) * scale), alpha: Math.round(alpha * 1000) / 1000 })
  }

  const drawing = {
    box,
    count,
    still: circles(still, dot / 2),
    resting: circles(flaring, (dot / 2) * REST),
    calm: circles(flaring, dot / 2),
    steps,
  }
  drawings.set(key, drawing)
  return drawing
}

/** The cells of a path through the grid, in order, as indexes. */
type Path = number[]
const at = (row: number, col: number) => row * GRID + col

/** Clockwise round the edge from the top-left corner, then the next ring in, down to the middle. */
function spiralPath(): Path {
  const path: Path = []
  let top = 0, left = 0, bottom = GRID - 1, right = GRID - 1
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) path.push(at(top, c))
    for (let r = top + 1; r <= bottom; r++) path.push(at(r, right))
    if (top < bottom) for (let c = right - 1; c >= left; c--) path.push(at(bottom, c))
    if (left < right) for (let r = bottom - 1; r > top; r--) path.push(at(r, left))
    top++, left++, bottom--, right--
  }
  return path
}

/** Left to right along the top row, right to left along the next, and so on down. */
function snakePath(): Path {
  return CELLS.map((_, i) => {
    const row = Math.floor(i / GRID)
    const step = i % GRID
    return at(row, row % 2 ? GRID - 1 - step : step)
  })
}

/** When in the turn each dot along a path flares, 0–1. Dots off the path stay dim (null). */
function along(path: Path) {
  const frames: (number | null)[] = CELLS.map(() => null)
  path.forEach((cell, i) => (frames[cell] = i / path.length))
  return frames
}

/** Each pattern: how long one turn takes, and when in the turn each dot flares (0–1), or null to stay dim. */
const patterns = {
  // A hand sweeping clockwise from twelve o'clock.
  spin: {
    turn: 1.2,
    frames: CELLS.map(({ row, col }) => (row === MID && col === MID ? 0 : (Math.atan2(row - MID, col - MID) / (2 * Math.PI) + 1.25) % 1)),
  },
  // One dot chasing round the edge, the middle left dim.
  orbit: { turn: 1.2, frames: along(spiralPath().slice(0, (GRID - 1) * 4)) },
  // A trail winding in from the corner to the middle.
  spiral: { turn: 2, frames: along(spiralPath()) },
  // A trail running back and forth down the rows.
  snake: { turn: 2, frames: along(snakePath()) },
  // A line passing from the top row to the bottom.
  scan: { turn: 1.2, frames: CELLS.map(({ row }) => (row / (GRID - 1)) * 0.6) },
  // A diagonal band from the top-left corner, then a rest.
  wave: { turn: 1.2, frames: CELLS.map(({ row, col }) => ((row + col) / ((GRID - 1) * 2)) * 0.6) },
  // Rings spreading out from the middle.
  ripple: { turn: 1.2, frames: CELLS.map(({ row, col }) => (Math.hypot(row - MID, col - MID) / Math.hypot(MID, MID)) * 0.5) },
  // Drops falling down each column, every column at its own time.
  rain: { turn: 1.2, frames: CELLS.map(({ row, col }) => ([0, 0.55, 0.25, 0.75, 0.4][col] + row * 0.12) % 1) },
  // The two halves of a checkerboard taking turns.
  checker: { turn: 1.2, frames: CELLS.map(({ row, col }) => ((row + col) % 2) * 0.5) },
} satisfies Record<string, { turn: number; frames: (number | null)[] }>

export type DotMatrixPattern = keyof typeof patterns
export const dotMatrixPatterns = Object.keys(patterns) as DotMatrixPattern[]

export interface DotMatrixLoaderProps extends Omit<ComponentProps<'span'>, 'children'> {
  pattern?: DotMatrixPattern
  size?: keyof typeof sizes
  /** Read out in place of the loader. */
  label?: string
}

/**
 * Something is loading: a 5 × 5 grid of dots that flare in a pattern, such as a sweep, a spiral
 * or falling rain. Draws in the current text color, so it sits inside a Button or on any surface.
 * With reduced motion the grid only breathes.
 *
 * Every dot makes the same flare at its own point in the turn, so a whole turn is drawn once, as a
 * strip of frames side by side (one per 1/60 s), and slid past the loader a frame at a time. That
 * moves one layer instead of animating 25 dots on 25 layers, which on a page full of them makes
 * everything else that moves cost more. It stays on the compositor, so it keeps going while the page
 * is busy. Dots are plain shapes with see-through fills, no opacity or transform of their own, so
 * the browser has nothing in them to keep track of; the dots at rest are drawn once, underneath.
 */
export function DotMatrixLoader({ pattern = 'spin', size = 'md', label = 'Loading', className, style, ...props }: DotMatrixLoaderProps) {
  const { box, count, still, resting, calm, steps } = draw(pattern, size)

  return (
    <span
      role="status"
      aria-label={label}
      className={cn('relative inline-block shrink-0 overflow-clip text-cui-fg motion-reduce:animate-pulse', className)}
      style={{ '--turn': `${patterns[pattern].turn}s`, '--frames': count, width: box, height: box, ...style } as CSSProperties}
      {...props}
    >
      <svg aria-hidden="true" width={box} height={box} fill="currentColor" fillOpacity={DIM} className="absolute left-0 top-0">
        <path d={still} />
        <path d={resting} className="motion-reduce:hidden" />
        {/* With reduced motion, the dots that would flare rest a little brighter, at full size. */}
        <path d={calm} fillOpacity={0.4} className="hidden motion-reduce:inline" />
      </svg>
      {/* The flares, frame after frame, over the dots at rest. Started part-way through each dot's turn,
          so the pattern is already moving on the first frame. */}
      <svg
        aria-hidden="true"
        width={count * box}
        height={box}
        fill="currentColor"
        className="absolute left-0 top-0 animate-[dot-matrix-turn_var(--turn)_steps(var(--frames))_infinite] motion-reduce:hidden"
      >
        {steps.map(({ d, alpha }, i) => (
          <path key={i} d={d} fillOpacity={alpha} />
        ))}
      </svg>
    </span>
  )
}
