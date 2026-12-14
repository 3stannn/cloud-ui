import { useEffect, useRef, type ComponentProps } from 'react'
import { cn } from '@/lib/cn'
import { prefersReducedMotion } from '@/lib/motion'
import { playPop } from '@/sounds/pop/pop'
import { playSquish, type SquishOptions } from '@/sounds/squish/squish'
import './cloud-buddy.css'

const sizes = { sm: 64, md: 96, lg: 128 } as const

export interface CloudBuddyProps extends Omit<ComponentProps<'span'>, 'children'> {
  size?: keyof typeof sizes
  /** Its body: a cloud, a round blob, a drop, a heart or a flower. Same eyes and tricks for each. */
  shape?: BuddyShape
  /**
   * eyes: stays put, its eyes track the cursor and it leans toward it.
   * cursor: floats after the cursor around its parent element, and drifts home when the cursor leaves.
   */
  follow?: 'eyes' | 'cursor'
  /**
   * Plays along: hops when you click it, flips when you double-click it, and gets blown apart when you
   * shake the cursor. Never on its own. Off when the OS asks for less motion.
   */
  tricks?: boolean
  /**
   * Plays sounds with its tricks: a Squish up as it hops or flips and down as it lands, and a Pop as
   * the pieces meet after it blows apart. Default true; pass false to keep it silent.
   */
  sound?: boolean
  /** Read out in place of the buddy. */
  label?: string
}

// Spring tuning: a touch under critical damping, so it settles with one soft overshoot.
const STIFF = 170
const DAMP = 20
// How far the eyes travel from center, in viewBox units.
const EYE_X = 7
const EYE_Y = 5

/**
 * Each shape is a few pieces drawn in one fill, so it reads as one body. The pieces listed last sit
 * hidden inside the silhouette and only show when it breaks up. `fly` is where each one heads, in
 * viewBox units. All of them fit the same 112 by 80 box, around the same eyes.
 */
type Fly = [number, number]
type Piece = { fly: Fly } & ({ d: string } | { x: number; y: number; w: number; h: number; rx: number })
const r2 = (n: number) => Math.round(n * 100) / 100
const circle = (cx: number, cy: number, r: number, fly: Fly): Piece => ({ x: cx - r, y: cy - r, w: r * 2, h: r * 2, rx: r, fly })

const CLOUD: Piece[] = [
  { x: 8, y: 40, w: 96, h: 36, rx: 18, fly: [0, 30] },
  circle(34, 46, 22, [-44, -12]),
  circle(62, 36, 28, [8, -44]),
  circle(86, 50, 18, [46, -8]),
  circle(22, 62, 12, [-50, 24]),
  circle(52, 64, 12, [-14, 44]),
  circle(76, 64, 11, [34, 36]),
  circle(46, 30, 10, [-28, -40]),
]

const BLOB: Piece[] = [
  circle(56, 44, 34, [0, 30]),
  circle(42, 32, 12, [-40, -32]),
  circle(70, 30, 11, [36, -40]),
  circle(38, 56, 11, [-46, 22]),
  circle(74, 56, 11, [44, 26]),
  circle(56, 60, 10, [-8, 46]),
]

// A round body with one corner left square, pointing up and to the right.
const DROP: Piece[] = [
  { d: 'M56 12H82A6 6 0 0 1 88 18V44A32 32 0 0 1 56 76A32 32 0 0 1 24 44A32 32 0 0 1 56 12Z', fly: [4, 30] },
  circle(44, 34, 10, [-40, -34]),
  circle(74, 26, 8, [42, -38]),
  circle(40, 58, 10, [-44, 22]),
  circle(66, 62, 10, [30, 40]),
]

// A diamond with a rounded tip, and a lobe on each of its upper sides.
const HEART: Piece[] = (() => {
  const cx = 56
  const cy = 51
  const side = 40
  const tip = 10
  const d = side / Math.SQRT2
  const t = tip / Math.SQRT2
  const diamond =
    `M${cx} ${r2(cy - d)}L${r2(cx + d)} ${cy}L${r2(cx + t)} ${r2(cy + d - t)}` +
    `A${tip} ${tip} 0 0 1 ${r2(cx - t)} ${r2(cy + d - t)}L${r2(cx - d)} ${cy}Z`
  return [
    { d: diamond, fly: [0, 34] },
    circle(r2(cx - d / 2), r2(cy - d / 2), side / 2, [-42, -28]),
    circle(r2(cx + d / 2), r2(cy - d / 2), side / 2, [42, -28]),
    circle(56, 46, 11, [0, -46]),
    circle(49, 59, 7, [-36, 32]),
    circle(63, 59, 7, [36, 32]),
  ]
})()

// A round middle ringed by seven petals, which fly straight out when it breaks up.
const FLOWER: Piece[] = (() => {
  const cx = 56
  const cy = 46
  const petals = Array.from({ length: 7 }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7
    return circle(r2(cx + Math.cos(a) * 21), r2(cy + Math.sin(a) * 21), 13, [r2(Math.cos(a) * 46), r2(Math.sin(a) * 46)])
  })
  return [circle(cx, cy, 24, [0, 30]), ...petals]
})()

const SHAPES = { cloud: CLOUD, blob: BLOB, drop: DROP, heart: HEART, flower: FLOWER }
export type BuddyShape = keyof typeof SHAPES

type Trick = 'jump' | 'flip' | 'disperse' | 'poof'

const OUT = 'cubic-bezier(0.15, 0.8, 0.3, 1)'
const IN = 'cubic-bezier(0.5, 0, 0.8, 0.4)'
// Pulls back a little, then snaps home past the mark.
const SNAP = 'cubic-bezier(0.5, -0.4, 0.3, 1.4)'

interface Spring {
  x: number
  v: number
  t: number
}
const spring = (): Spring => ({ x: 0, v: 0, t: 0 })

/** Semi-implicit Euler, stable at any frame rate since dt is clamped. */
function step(s: Spring, dt: number, k = STIFF, c = DAMP) {
  s.v += ((s.t - s.x) * k - s.v * c) * dt
  s.x += s.v * dt
}
const settled = (s: Spring) => Math.abs(s.v) < 0.01 && Math.abs(s.t - s.x) < 0.01
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

/**
 * A little cloud (or blob, drop, heart, flower) with two pill eyes that watches the cursor, or follows it around.
 * Following runs on one requestAnimationFrame loop that writes transforms straight to the DOM:
 * no React renders while it moves, and the loop sleeps as soon as it comes to rest.
 * Tricks play on their own layer with the Web Animations API, so they stack on top of the following.
 */
export function CloudBuddy({
  size = 'md',
  shape = 'cloud',
  follow = 'eyes',
  tricks = true,
  sound = true,
  label = `${shape[0].toUpperCase()}${shape.slice(1)} buddy`,
  className,
  style,
  ...props
}: CloudBuddyProps) {
  const px = sizes[size]
  const anchor = useRef<HTMLSpanElement>(null)
  const body = useRef<HTMLSpanElement>(null)
  const stunt = useRef<HTMLSpanElement>(null)
  const eyes = useRef<SVGGElement>(null)
  const lids = useRef<SVGGElement>(null)
  const puffs = useRef<(SVGRectElement | SVGPathElement | null)[]>([])
  const pieces = SHAPES[shape] ?? CLOUD

  useEffect(() => {
    const home = anchor.current
    const bodyEl = body.current
    const stuntEl = stunt.current
    const eyesEl = eyes.current
    const lidsEl = lids.current
    if (!home || !bodyEl || !stuntEl || !eyesEl || !lidsEl) return

    const reduced = prefersReducedMotion()
    const playful = tricks && !reduced
    const ex = spring()
    const ey = spring()
    const bx = spring()
    const by = spring()
    let pointer: { x: number; y: number } | null = null
    let frame = 0
    let last = 0

    const aim = () => {
      const r = home.getBoundingClientRect()
      // The docs stage may scale the demo; move in the element's own pixels.
      const scale = r.width / home.offsetWidth || 1
      if (!pointer) {
        ex.t = ey.t = bx.t = by.t = 0
        return
      }
      // Offset of the cursor from where the buddy is right now, in local px.
      let dx = (pointer.x - (r.left + r.width / 2)) / scale - bx.x
      let dy = (pointer.y - (r.top + r.height / 2)) / scale - by.x

      if (follow === 'cursor' && home.parentElement) {
        const p = home.parentElement.getBoundingClientRect()
        const inside = pointer.x >= p.left && pointer.x <= p.right && pointer.y >= p.top && pointer.y <= p.bottom
        if (!inside) {
          bx.t = by.t = 0
        } else {
          // Stop just beside the cursor instead of under it.
          const d = Math.hypot(dx, dy) || 1
          const gap = Math.min(d, px * 0.75)
          bx.t = clamp(bx.x + dx - (dx / d) * gap, (p.left - r.left) / scale, (p.right - r.right) / scale)
          by.t = clamp(by.x + dy - (dy / d) * gap, (p.top - r.top) / scale, (p.bottom - r.bottom) / scale)
        }
      } else {
        // Lean a few px toward the cursor.
        const d = Math.hypot(dx, dy) || 1
        const pull = Math.min(1, d / 240) * px * 0.05
        bx.t = (dx / d) * pull
        by.t = (dy / d) * pull
      }

      // Eyes reach full travel at about two body-widths away.
      const reach = px * 2
      ex.t = clamp(dx / reach, -1, 1) * EYE_X
      ey.t = clamp(dy / reach, -1, 1) * EYE_Y
    }

    const paint = () => {
      eyesEl.setAttribute('transform', `translate(${ex.x.toFixed(2)} ${ey.x.toFixed(2)})`)
      // Tilt into horizontal motion and stretch a little with speed, like a soft thing in the wind.
      const tilt = follow === 'cursor' ? clamp(bx.v * 0.025, -14, 14) : clamp(bx.x * 0.9, -6, 6)
      const speed = Math.min(Math.hypot(bx.v, by.v) * 0.00025, 0.1)
      // A 2D transform with no will-change: the browser redraws the cloud at each new size, where a
      // promoted layer would be stretched from its first bitmap and pixelate as it squashes.
      bodyEl.style.transform =
        `translate(${bx.x.toFixed(2)}px, ${by.x.toFixed(2)}px) rotate(${tilt.toFixed(2)}deg) ` +
        `scale(${(1 + speed).toFixed(3)}, ${(1 - speed * 0.6).toFixed(3)})`
    }

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      aim()
      if (reduced) {
        // No springing: eyes jump to where they look, the body stays home.
        ex.x = ex.t
        ey.x = ey.t
        bx.x = by.x = bx.v = by.v = 0
        paint()
        frame = 0
        return
      }
      step(ex, dt, 260, 22)
      step(ey, dt, 260, 22)
      step(bx, dt)
      step(by, dt)
      paint()
      frame = settled(ex) && settled(ey) && settled(bx) && settled(by) ? 0 : requestAnimationFrame(tick)
    }

    const wake = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    /* ───────── Blinks ───────── */

    const blink = (twice = Math.random() < 0.2) => {
      lidsEl.animate(
        twice
          ? [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.1)', offset: 0.2 }, { transform: 'scaleY(1)', offset: 0.45 }, { transform: 'scaleY(0.1)', offset: 0.65 }, { transform: 'scaleY(1)' }]
          : [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.1)', offset: 0.4 }, { transform: 'scaleY(1)' }],
        { duration: twice ? 360 : 180, easing: 'ease-in-out' },
      )
    }

    /* ───────── Tricks ───────── */

    let busy = false
    let queued: Trick | null = null
    const timers = new Set<number>()
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        fn()
      }, ms)
      timers.add(id)
    }

    /* ───────── Sounds ───────── */

    // Each plays from where the cloud is on screen, `ms` into the trick.
    const at = (ms: number, play: () => void) => {
      if (!sound) return
      if (ms > 0) later(play, ms)
      else play()
    }
    const squishAt = (ms: number, o: SquishOptions) => at(ms, () => playSquish(o, bodyEl))
    const popAt = (ms: number, volume = 1) => at(ms, () => playPop({ pitch: -2, rise: 7, volume }, bodyEl))
    // Springing up, and plopping down.
    const TAKEOFF: SquishOptions = { bend: 5, pitch: 3, volume: 0.8 }
    const LANDING: SquishOptions = { bend: -4, pitch: -5, volume: 0.6 }

    /** A soft landing: squash wide, then settle. */
    const wobble = () => {
      stuntEl.style.transformOrigin = '50% 100%'
      stuntEl.animate(
        [{ transform: 'scale(1, 1)' }, { transform: 'scale(1.12, 0.88)', offset: 0.3 }, { transform: 'scale(0.96, 1.04)', offset: 0.65 }, { transform: 'scale(1, 1)' }],
        { duration: 420, easing: 'ease-out' },
      )
    }

    const jump = () => {
      const h = px * 0.5
      stuntEl.style.transformOrigin = '50% 100%'
      // Off the ground as the crouch ends, down at 74%.
      squishAt(115, TAKEOFF)
      squishAt(533, LANDING)
      return stuntEl.animate(
        [
          { transform: 'translateY(0) scale(1, 1)', easing: 'ease-out' },
          // Crouch.
          { transform: 'translateY(0) scale(1.14, 0.84)', offset: 0.16, easing: OUT },
          // Up, stretched tall.
          { transform: `translateY(${-h}px) scale(0.94, 1.08)`, offset: 0.48, easing: IN },
          // Down, and squash on landing.
          { transform: 'translateY(0) scale(1.02, 0.98)', offset: 0.74, easing: 'ease-out' },
          { transform: 'translateY(0) scale(1.12, 0.86)', offset: 0.84, easing: 'ease-out' },
          { transform: 'translateY(0) scale(1, 1)' },
        ],
        { duration: 720 },
      ).finished
    }

    const flip = () => {
      const h = px * 0.7
      // Flip the way it's heading, or either way if it's still.
      const dir = Math.abs(bx.v) > 40 ? Math.sign(bx.v) : pick([-1, 1])
      stuntEl.style.transformOrigin = '50% 55%'
      // Off the ground, over without a sound, and down at 76%.
      squishAt(132, { ...TAKEOFF, pitch: 4, bend: 6 })
      squishAt(714, LANDING)
      return stuntEl.animate(
        [
          { transform: 'translateY(0) rotate(0deg) scale(1, 1)', easing: 'ease-out' },
          { transform: 'translateY(0) rotate(0deg) scale(1.16, 0.82)', offset: 0.14, easing: OUT },
          { transform: `translateY(${-h}px) rotate(${dir * 180}deg) scale(0.92, 0.92)`, offset: 0.46, easing: IN },
          { transform: `translateY(0) rotate(${dir * 360}deg) scale(1, 1)`, offset: 0.76, easing: 'ease-out' },
          { transform: `translateY(0) rotate(${dir * 360}deg) scale(1.14, 0.86)`, offset: 0.86, easing: 'ease-out' },
          { transform: `translateY(0) rotate(${dir * 360}deg) scale(1, 1)` },
        ],
        { duration: 940 },
      ).finished
    }

    /**
     * Breaks into its puffs and pulls itself back together.
     * disperse: the puffs scatter and hang while the eyes, left floating, spin dizzily, then snap back.
     * poof: the puffs fade out as they scatter and it reforms at home.
     */
    const scatter = (fade: boolean) => {
      const D = fade ? 1500 : 1700
      // The puffs snap home about two thirds of the way through their last stretch (the SNAP curve
      // crosses 1 at ~0.67): 87% of the way through blown apart, 83% for a poof. It closes with a pop.
      const arrive = fade ? 0.835 : 0.875
      popAt(D * arrive + 10, fade ? 0.6 : 0.9)
      const runs = puffs.current.map((el, i) => {
        if (!el || !pieces[i]) return Promise.resolve()
        const [fx, fy] = pieces[i].fly
        const spin = (i % 2 ? 1 : -1) * (18 + i * 6)
        const out = `translate(${fx}px, ${fy}px) rotate(${spin}deg) scale(0.6)`
        const drift = `translate(${fx * 1.15}px, ${fy * 1.15 + 4}px) rotate(${spin * 1.3}deg) scale(0.5)`
        const rest = 'translate(0px, 0px) rotate(0deg) scale(1)'
        return el.animate(
          fade
            ? [
                { transform: rest, opacity: 1, easing: OUT },
                { transform: out, opacity: 0, offset: 0.38 },
                { transform: drift, opacity: 0, offset: 0.5, easing: SNAP },
                { transform: rest, opacity: 1 },
              ]
            : [
                { transform: rest, easing: OUT },
                { transform: out, offset: 0.26, easing: 'ease-in-out' },
                { transform: drift, offset: 0.62, easing: SNAP },
                { transform: rest },
              ],
          // Inner puffs leave a beat after the outer ones, and come home a beat later.
          { duration: D, delay: i * 18 },
        ).finished
      })

      if (fade) {
        eyesEl.animate([{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0, offset: 0.62 }, { opacity: 1, offset: 0.85 }, { opacity: 1 }], { duration: D })
        // Out of sight: go home in one step instead of drifting there.
        later(() => {
          bx.x = by.x = bx.v = by.v = 0
          paint()
          wake()
        }, D * 0.45)
      } else {
        // The eyes stay put and spin around each other, dazed.
        lidsEl.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(720deg)' }], { duration: D * 0.42, delay: D * 0.2, easing: 'ease-in-out' })
      }
      return Promise.all(runs).then(() => {
        wobble()
        blink(true)
      })
    }

    const run = (trick: Trick) => {
      if (!playful) return
      if (busy) {
        // Remember the latest ask and do it next.
        queued = trick
        return
      }
      busy = true
      const done =
        trick === 'jump' ? jump().then(() => blink(false)) : trick === 'flip' ? flip().then(() => blink(true)) : scatter(trick === 'poof')
      done
        .catch(() => {})
        .then(() => {
          busy = false
          const next = queued
          queued = null
          if (next) run(next)
        })
    }

    // A quick back-and-forth shake of the cursor blows it apart.
    let lastX: number | null = null
    let lastDir = 0
    let turns: number[] = []
    const watchShake = (x: number) => {
      const dx = lastX === null ? 0 : x - lastX
      lastX = x
      if (Math.abs(dx) < 6) return
      const dir = Math.sign(dx)
      const now = performance.now()
      if (lastDir && dir !== lastDir) {
        turns = turns.filter((t) => now - t < 700)
        turns.push(now)
        if (turns.length >= 5) {
          turns = []
          run('disperse')
        }
      }
      lastDir = dir
    }

    /* ───────── Input ───────── */

    const onMove = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY }
      wake()
      watchShake(e.clientX)
    }
    const onLeave = () => {
      pointer = null
      lastX = null
      // Away from home, it poofs and reforms there instead of floating back.
      if (follow === 'cursor' && !busy && Math.hypot(bx.x, by.x) > px) run('poof')
      wake()
    }
    // Only a click on the cloud itself counts. It's told by position, so the cloud never has to take
    // pointer events and never blocks a click meant for the page around it.
    const onCloud = (e: MouseEvent) => {
      const r = stuntEl.getBoundingClientRect()
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    }
    const onDown = (e: PointerEvent) => {
      if (e.isPrimary && e.button === 0 && onCloud(e)) run('jump')
    }
    const onDouble = (e: MouseEvent) => {
      if (onCloud(e)) run('flip')
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', wake, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    if (playful) {
      window.addEventListener('pointerdown', onDown, { passive: true })
      window.addEventListener('dblclick', onDouble, { passive: true })
    }

    // Blink at uneven intervals, now and then twice. Not in the middle of a trick.
    let blinkTimer = 0
    const blinkLoop = () => {
      if (!reduced && !busy) blink()
      blinkTimer = window.setTimeout(blinkLoop, 2400 + Math.random() * 3600)
    }
    blinkTimer = window.setTimeout(blinkLoop, 1200 + Math.random() * 2000)

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(blinkTimer)
      timers.forEach(clearTimeout)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('dblclick', onDouble)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [follow, px, tricks, sound, pieces])

  const h = Math.round((px * 80) / 112)
  return (
    <span
      ref={anchor}
      role="img"
      aria-label={label}
      className={cn('cloud-buddy relative inline-flex shrink-0 text-cui-fg', className)}
      style={{ width: px, height: h, ...style }}
      {...props}
    >
      <span ref={body} className="absolute inset-0 origin-[50%_80%]">
        <span ref={stunt} className="absolute inset-0">
          <span className="cloud-buddy-float absolute inset-0">
            <svg viewBox="0 0 112 80" width={px} height={h} aria-hidden="true" className="overflow-visible">
              <g className="cloud-buddy-puff">
                {pieces.map((p, i) => {
                  const ref = (el: SVGRectElement | SVGPathElement | null) => {
                    puffs.current[i] = el
                  }
                  return 'd' in p ? (
                    <path key={`${shape}-${i}`} ref={ref} d={p.d} />
                  ) : (
                    <rect key={`${shape}-${i}`} ref={ref} x={p.x} y={p.y} width={p.w} height={p.h} rx={p.rx} />
                  )
                })}
              </g>
              <g ref={eyes}>
                <g ref={lids} className="cloud-buddy-lids" fill="currentColor">
                  <rect x="45" y="43" width="7" height="14" rx="3.5" />
                  <rect x="61" y="43" width="7" height="14" rx="3.5" />
                </g>
              </g>
            </svg>
          </span>
        </span>
      </span>
    </span>
  )
}
