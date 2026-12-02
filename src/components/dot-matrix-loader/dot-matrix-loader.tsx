import type { CSSProperties, ComponentProps } from 'react'
import { cn } from '@/lib/cn'
import './dot-matrix-loader.css'

const GRID = 5
const MID = (GRID - 1) / 2
const CELLS = Array.from({ length: GRID * GRID }, (_, i) => ({ row: Math.floor(i / GRID), col: i % GRID }))

// Dot and gap from the size scale.
const sizes = {
  sm: { dot: 'size-0.5', gap: 'gap-0.5' },
  md: { dot: 'size-1', gap: 'gap-0.5' },
  lg: { dot: 'size-2', gap: 'gap-1' },
} as const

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
 */
export function DotMatrixLoader({ pattern = 'spin', size = 'md', label = 'Loading', className, style, ...props }: DotMatrixLoaderProps) {
  const s = sizes[size]
  const { turn, frames } = patterns[pattern]

  return (
    <span
      role="status"
      aria-label={label}
      className={cn('inline-grid shrink-0 grid-cols-5 text-fg motion-reduce:animate-pulse', s.gap, className)}
      style={{ '--turn': `${turn}s`, ...style } as CSSProperties}
      {...props}
    >
      {frames.map((t, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            'rounded-full bg-current opacity-15',
            t !== null && 'animate-[dot-matrix-flare_var(--turn)_ease-out_infinite] motion-reduce:animate-none motion-reduce:opacity-40',
            s.dot,
          )}
          // Started part-way through, so the pattern is already moving on the first frame.
          style={t === null ? undefined : { animationDelay: `${(t - 1) * turn}s` }}
        />
      ))}
    </span>
  )
}
