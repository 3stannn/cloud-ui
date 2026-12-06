import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/cn'

/*
  The tape, in px. The reel window is 224 by 64. Each hub (radius 24) is 32 in from its end, and the
  tape window between them runs from x 64 to 160, so a spool shows through it once it's wider than 32.
*/
const EMPTY = 28 // a spool with only the leader on it
const FULL = 72 // a spool with the whole tape on it
/** How fast the tape runs past the head, in px a second: an empty hub turns about once a second. */
const SPEED = 160
/** The most a hub turns in one frame. Past half a tooth (30°) the eye reads the spin backwards. */
const MAX_TURN = 20

/** Spool radii at progress p (0 to 1). Tape length goes with a spool's area, so it's r² that moves evenly. */
function spools(p: number) {
  const span = FULL * FULL - EMPTY * EMPTY
  return { left: Math.sqrt(FULL * FULL - p * span), right: Math.sqrt(EMPTY * EMPTY + p * span) }
}

/** A motor's run: speeds up, then brakes. */
const windEase = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)

/** 0:00, or 1:02:03 past an hour. */
function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

export interface CassettePlayerProps extends Omit<ComponentProps<'div'>, 'title' | 'children'> {
  title: ReactNode
  /** The small line above the title, like the band's name on a tape's label. */
  artist?: ReactNode
  /** A catalog number in the label's top corner, e.g. 'QH-014'. */
  code?: ReactNode
  /** The audio to play. Leave out to run a silent clock over `duration`, e.g. when you drive playback yourself. */
  src?: string
  /**
   * An audio element you own, to play `src` through. It isn't paused when the player unmounts, so playback
   * can carry on while the tape is gone and pick up where it is when it comes back.
   * Leave out and the player makes its own, which stops when it unmounts.
   */
  audio?: HTMLAudioElement
  /** Length in seconds. With `src` it is read from the file once it loads. */
  duration?: number
  playing?: boolean
  defaultPlaying?: boolean
  onPlayingChange?: (playing: boolean) => void
  muted?: boolean
  defaultMuted?: boolean
  onMutedChange?: (muted: boolean) => void
  /** The tape reached its end. Playback stops; start the next track here to keep going. */
  onEnded?: () => void
  /**
   * Rewind was pressed. `run` is how long the tape takes to wind back, in seconds: up to 1.2, or 0 when
   * it's already at the start or the OS asks for less motion. Play a sound from here to match the reels.
   */
  onRewind?: (run: number) => void
}

/**
 * A cassette that plays. The label carries the title, a catalog number and a seek bar; through the window the
 * hubs turn while it plays and the tape winds from one spool onto the other. Rewind runs it back to
 * the start, spools and all. It stays black with a white label in light and dark themes alike.
 */
export function CassettePlayer({
  title,
  artist,
  code,
  src,
  audio: audioProp,
  duration: durationProp = 0,
  playing: playingProp,
  defaultPlaying = false,
  onPlayingChange,
  muted: mutedProp,
  defaultMuted = false,
  onMutedChange,
  onEnded,
  onRewind,
  className,
  ...props
}: CassettePlayerProps) {
  const [playing, setPlaying] = useControllableState({ value: playingProp, defaultValue: defaultPlaying, onChange: onPlayingChange })
  const [muted, setMuted] = useControllableState({ value: mutedProp, defaultValue: defaultMuted, onChange: onMutedChange })
  const reduced = useReducedMotion()
  const [time, setTime] = useState(0)
  const [loaded, setLoaded] = useState(0)
  const duration = loaded || durationProp
  // The element that plays `src`: yours, or one of its own that stops when the player goes.
  const [own] = useState(() => (typeof Audio === 'undefined' ? null : Object.assign(new Audio(), { preload: 'metadata' })))
  useEffect(() => () => own?.pause(), [own])
  const audio = src ? (audioProp ?? own) : null

  // Latest values for the frame loop and audio events, which outlive a render.
  const live = useRef({ time, duration, playing, onEnded, setPlaying })
  live.current = { time, duration, playing, onEnded, setPlaying }

  // A new track starts at the top. A file starts wherever its element is, so a tape that comes back
  // to a track already playing shows its real time.
  useEffect(() => {
    if (!src || !audio) {
      setTime(0)
      setLoaded(0)
      return
    }
    if (audio.getAttribute('src') !== src) audio.src = src
    setTime(audio.currentTime)
    setLoaded(Number.isFinite(audio.duration) ? audio.duration : 0)

    const onMeta = () => setLoaded(audio.duration)
    // Media keys and the OS can pause or play the file too; follow them. A pause while a new file
    // loads (readyState drops) is the swap, not the listener.
    const onPause = () => live.current.playing && !audio.ended && audio.readyState >= 2 && live.current.setPlaying(false)
    const onPlay = () => !live.current.playing && live.current.setPlaying(true)
    const onEnd = () => {
      live.current.setPlaying(false)
      live.current.onEnded?.()
    }
    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('ended', onEnd)
    return () => {
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('ended', onEnd)
    }
  }, [audio, src, title])

  // Play and pause follow `playing`. A track with no file silences your element, so the last file doesn't play on under it.
  useEffect(() => {
    if (!audio) {
      audioProp?.pause()
      return
    }
    if (playing) audio.play().catch(() => live.current.setPlaying(false))
    else audio.pause()
  }, [audio, audioProp, playing, src])

  useEffect(() => {
    if (audio) audio.muted = muted
  }, [audio, muted])

  // Read the clock every frame while playing, so the bar and hubs move smoothly instead of in timeupdate's steps.
  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    let ended = false
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      if (audio) {
        setTime(audio.currentTime)
      } else {
        const { time: t, duration: d } = live.current
        const next = t + dt
        // Keep the loop running past the end: onEnded may start the next track without `playing` ever changing,
        // and the new track's time reset to 0 lets the clock run again.
        if (d && next >= d) {
          if (!ended) {
            ended = true
            setTime(d)
            live.current.setPlaying(false)
            live.current.onEnded?.()
          }
        } else {
          ended = false
          setTime(next)
        }
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [audio, playing])

  // Where the tape looks to be: the seek bar's thumb while it's dragged, a run back during a rewind,
  // otherwise the real time. The reels follow it, so dragging the bar winds the tape by hand.
  const [drag, setDrag] = useState<number | null>(null)
  const [wind, setWind] = useState<{ from: number; k: number } | null>(null)
  const windFrame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(windFrame.current), [])
  const shown = drag ?? (wind ? wind.from + (time - wind.from) * windEase(wind.k) : time)
  const p = duration ? Math.min(1, Math.max(0, shown / duration)) : 0
  const spool = spools(p)

  // Turn the hubs by the tape that ran past since the last frame. A small spool turns faster than a full
  // one, as on a real deck. Written straight to the elements, as nothing else on the page depends on it.
  const leftHub = useRef<SVGSVGElement>(null)
  const rightHub = useRef<SVGSVGElement>(null)
  const turn = useRef({ at: shown, left: 0, right: 0 })
  useLayoutEffect(() => {
    const t = turn.current
    const run = (shown - t.at) * SPEED
    t.at = shown
    if (reduced) return
    const by = (r: number) => Math.max(-MAX_TURN, Math.min(MAX_TURN, ((run / r) * 180) / Math.PI))
    t.left = (t.left + by(spool.left)) % 360
    t.right = (t.right + by(spool.right)) % 360
    leftHub.current?.style.setProperty('rotate', `${t.left}deg`)
    rightHub.current?.style.setProperty('rotate', `${t.right}deg`)
  }, [shown, spool.left, spool.right, reduced])

  const seek = (to: number) => {
    const t = Math.min(duration || 0, Math.max(0, to))
    setTime(t)
    if (audio) audio.currentTime = t
  }

  const stopWind = () => {
    cancelAnimationFrame(windFrame.current)
    setWind(null)
  }

  /** Back to the start. The tape runs back over a moment, longer the further it has to go. */
  const rewind = () => {
    const from = shown
    stopWind()
    seek(0)
    if (reduced || from <= 0) return onRewind?.(0)
    const ms = Math.min(1200, 400 + from * 4)
    onRewind?.(ms / 1000)
    const start = performance.now()
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms)
      setWind(k < 1 ? { from, k } : null)
      if (k < 1) windFrame.current = requestAnimationFrame(step)
    }
    setWind({ from, k: 0 })
    windFrame.current = requestAnimationFrame(step)
  }

  return (
    // Always a black tape with a white label: it keeps the light theme's colors in every theme. The faint
    // inner edge holds it apart from a dark page.
    <div
      data-cui-theme="light"
      className={cn(
        'relative flex w-120 flex-col items-center rounded-cui-card bg-cui-primary px-12 pt-4 text-cui-fg inset-ring inset-ring-cui-on-primary/12',
        className,
      )}
      {...props}
    >
      {/* A screw in each corner, centered on the corner's curve. */}
      <Screw className="left-4 top-4" turn={20} />
      <Screw className="right-4 top-4" turn={65} />
      <Screw className="bottom-4 left-4" turn={-15} />
      <Screw className="bottom-4 right-4" turn={40} />

      {/* The label. It sits 16 in from the shell's top edge, so its corners are the card's less 16. */}
      <div className="w-full rounded-[calc(var(--cui-card-radius)-16px)] bg-cui-canvas p-6">
        {/* The catalog number sits in the top corner, on the artist's line. */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col">
            {artist && <p className="truncate text-[12px] font-semibold uppercase leading-4 tracking-wider text-cui-muted">{artist}</p>}
            <p className="truncate text-[16px] font-bold leading-6">{title}</p>
          </div>
          {code && <span className="shrink-0 text-[12px] font-medium leading-4 tabular-nums text-cui-muted">{code}</span>}
        </div>

        {/* Stripes run edge to edge behind the window, the label's own color ringing it off from them. */}
        <div className="relative -mx-6 mt-4 flex h-16 justify-center">
          <div aria-hidden className="absolute inset-0 flex flex-col justify-center gap-1">
            <span className="h-2 bg-cui-fg" />
            <span className="h-2 bg-cui-fg/56" />
            <span className="h-2 bg-cui-fg/24" />
          </div>
          <div className="relative flex w-56 items-center justify-between rounded-full bg-cui-primary p-2 ring-4 ring-cui-canvas">
            <Hub ref={leftHub} />
            {/* The tape window: each spool shows as an arc, one shrinking as the other grows, seen through a
                smoked glass pane with the tape scale's marks on it. The pane sits 4 in, so its corners are 8 less 4. */}
            <div aria-hidden className="relative h-12 w-24 overflow-hidden rounded-lg bg-cui-on-primary/8">
              <Spool x={-32} r={spool.left} />
              <Spool x={128} r={spool.right} />
              <span className="absolute inset-1 flex items-center justify-center gap-4 rounded-sm bg-linear-to-b from-cui-on-primary/24 to-cui-on-primary/8 inset-ring inset-ring-cui-on-primary/12">
                <span className="h-4 w-px bg-cui-on-primary/48" />
                <span className="h-4 w-px bg-cui-on-primary/48" />
                <span className="h-4 w-px bg-cui-on-primary/48" />
                <span className="h-4 w-px bg-cui-on-primary/48" />
              </span>
            </div>
            <Hub ref={rightHub} />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <SeekBar
            value={shown}
            duration={duration}
            onScrub={(t) => {
              if (t !== null && wind) stopWind()
              setDrag(t)
            }}
            onSeek={seek}
          />
          <div className="flex justify-between text-[12px] font-medium leading-4 tabular-nums text-cui-muted">
            <span>{formatTime(shown)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {/* The deck: the raised wedge along the bottom edge, with the keys on it. */}
      <div className="relative mt-4 flex h-16 w-64 items-center justify-center gap-3">
        <svg aria-hidden viewBox="0 0 256 64" className="absolute inset-0 size-full fill-cui-on-primary/8">
          <path d="M0 64 28 8Q32 0 40 0H216Q224 0 228 8L256 64Z" />
        </svg>
        <DeckButton label="Rewind" onClick={rewind}>
          <RewindIcon />
        </DeckButton>
        <button
          type="button"
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={() => {
            // Play at the end starts the tape over.
            if (!playing && duration && time >= duration) seek(0)
            setPlaying(!playing)
          }}
          className="relative flex size-12 items-center justify-center rounded-full bg-cui-on-primary text-cui-primary transition-[scale,opacity] duration-200 ease-cui-spring hover:opacity-88 active:scale-90"
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <DeckButton label={muted ? 'Unmute' : 'Mute'} aria-pressed={muted} onClick={() => setMuted(!muted)}>
          {muted ? <MutedIcon /> : <VolumeIcon />}
        </DeckButton>
      </div>
    </div>
  )
}

function DeckButton({ label, children, ...props }: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="relative flex size-8 items-center justify-center rounded-full bg-cui-on-primary/12 text-cui-on-primary transition-[scale,background-color] duration-200 ease-cui-spring hover:bg-cui-on-primary/20 active:scale-90"
      {...props}
    >
      {children}
    </button>
  )
}

/** The six notches around a hub's rim, cut 6 deep and 4 wide, as one outline. */
const HUB_PATH = (() => {
  const R = 24
  const w = 2
  const depth = 6
  const at = (a: number, along: number, across: number) => {
    const x = 24 + Math.cos(a) * along - Math.sin(a) * across
    const y = 24 + Math.sin(a) * along + Math.cos(a) * across
    return `${x.toFixed(2)} ${y.toFixed(2)}`
  }
  const rim = Math.sqrt(R * R - w * w)
  let d = ''
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2
    d += `${i ? 'A24 24 0 0 1 ' : 'M'}${at(a, rim, -w)}L${at(a, R - depth, -w)}L${at(a, R - depth, w)}L${at(a, rim, w)}`
  }
  // Close the last arc back to the first notch, then cut the spindle hole.
  return `${d}A24 24 0 0 1 ${at(-Math.PI / 2, rim, -w)}ZM30 24A6 6 0 1 0 18 24A6 6 0 1 0 30 24Z`
})()

/** A reel's hub, the label's color, with its notches and spindle hole cut through to the shell. */
function Hub({ ref }: { ref: Ref<SVGSVGElement> }) {
  return (
    <svg ref={ref} aria-hidden viewBox="0 0 48 48" className="size-12 shrink-0 fill-cui-canvas">
      <path d={HUB_PATH} fillRule="evenodd" />
    </svg>
  )
}

/** The tape wound on one spool, a flat disc centered on its hub `x` px from the tape window's left edge. */
function Spool({ x, r }: { x: number; r: number }) {
  return <span className="absolute rounded-full bg-cui-on-primary/16" style={{ left: x - r, top: 24 - r, width: r * 2, height: r * 2 }} />
}

/** A cross-head screw, its slot cut through to the shell. */
function Screw({ className, turn }: { className: string; turn: number }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn('absolute size-4 fill-cui-on-primary/24', className)} style={{ rotate: `${turn}deg` }}>
      <path fillRule="evenodd" d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0ZM7 3v4H3v2h4v4h2V9h4V7H9V3Z" />
    </svg>
  )
}

/** The time line. Drag or click anywhere on it; arrows step 5 seconds, Home and End jump to the ends. */
function SeekBar({
  value,
  duration,
  onScrub,
  onSeek,
}: {
  value: number
  duration: number
  /** The time under the pointer while it drags, then null when it lets go. */
  onScrub: (t: number | null) => void
  onSeek: (t: number) => void
}) {
  const track = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const pct = duration ? Math.min(100, (value / duration) * 100) : 0

  const at = (e: PointerEvent) => {
    const r = track.current!.getBoundingClientRect()
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * duration
  }

  const keys: Record<string, (t: number) => number> = {
    ArrowRight: (t) => t + 5,
    ArrowUp: (t) => t + 5,
    ArrowLeft: (t) => t - 5,
    ArrowDown: (t) => t - 5,
    PageUp: (t) => t + 30,
    PageDown: (t) => t - 30,
    Home: () => 0,
    End: () => duration,
  }

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={duration ? 0 : -1}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(value)}
      aria-valuetext={`${formatTime(value)} of ${formatTime(duration)}`}
      data-dragging={dragging || undefined}
      className="group flex h-4 cursor-pointer touch-none items-center rounded-full"
      onPointerDown={(e) => {
        if (!duration || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
        onScrub(at(e))
      }}
      onPointerMove={(e) => dragging && onScrub(at(e))}
      onPointerUp={(e) => {
        if (!dragging) return
        setDragging(false)
        onSeek(at(e))
        onScrub(null)
      }}
      onPointerCancel={() => {
        setDragging(false)
        onScrub(null)
      }}
      onKeyDown={(e: KeyboardEvent) => {
        const move = keys[e.key]
        if (!move || !duration) return
        e.preventDefault()
        onSeek(move(value))
      }}
    >
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-cui-line-strong transition-[height] duration-200 ease-cui-glide group-hover:h-2 group-data-dragging:h-2">
        <div className="absolute inset-y-0 left-0 rounded-full bg-cui-fg" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/* ───────── Icons ───────── */

const icon = {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: '0 0 24 24',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

function PlayIcon() {
  return (
    <svg {...icon} fill="currentColor" className="size-4">
      {/* Its box sits a little right of center: a triangle's weight is on its flat side, so true center looks off to the left. */}
      <path transform="translate(-0.75 0)" d="M7 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 7 5.5Z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg {...icon} fill="currentColor" className="size-4">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  )
}

function RewindIcon() {
  return (
    <svg {...icon} fill="currentColor" className="size-4">
      <path d="M11 7v10a1 1 0 0 1-1.56.83l-7-5a1 1 0 0 1 0-1.66l7-5A1 1 0 0 1 11 7Z" />
      <path d="M21 7v10a1 1 0 0 1-1.56.83l-7-5a1 1 0 0 1 0-1.66l7-5A1 1 0 0 1 21 7Z" />
    </svg>
  )
}

function VolumeIcon() {
  return (
    <svg {...icon} fill="none" className="size-4">
      <path fill="currentColor" d="M11 5.5v13a.75.75 0 0 1-1.28.53L6.3 15.6a2 2 0 0 0-1.42-.6H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h.88a2 2 0 0 0 1.42-.6l3.42-3.43A.75.75 0 0 1 11 5.5Z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6" />
      <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  )
}

function MutedIcon() {
  return (
    <svg {...icon} fill="none" className="size-4">
      <path fill="currentColor" d="M11 5.5v13a.75.75 0 0 1-1.28.53L6.3 15.6a2 2 0 0 0-1.42-.6H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h.88a2 2 0 0 0 1.42-.6l3.42-3.43A.75.75 0 0 1 11 5.5Z" />
      <path d="m15.5 9.5 5 5" />
      <path d="m20.5 9.5-5 5" />
    </svg>
  )
}
