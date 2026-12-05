import { useEffect, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'
import './music-player.css'

// Equalizer bar peaks (px) and speeds (s), uneven so the bars never move as one.
const BARS = [
  { peak: 8, speed: 0.9 },
  { peak: 12, speed: 0.7 },
  { peak: 6, speed: 1.1 },
  { peak: 12, speed: 0.8 },
  { peak: 8, speed: 0.6 },
  { peak: 12, speed: 1 },
  { peak: 4, speed: 0.75 },
  { peak: 8, speed: 0.95 },
]

/** 0:00, or 1:02:03 past an hour. */
export function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

export interface MusicPlayerProps extends Omit<ComponentProps<'div'>, 'title' | 'children'> {
  title: ReactNode
  artist?: ReactNode
  /** An image URL, or any element (an <img>, an <svg>) to fill the square. Leave out for a placeholder. */
  cover?: string | ReactNode
  /** Accessible text for a cover URL. */
  coverAlt?: string
  /** The audio to play. Leave out to run a silent clock over `duration`, e.g. when you drive playback yourself. */
  src?: string
  /**
   * An audio element you own, to play `src` through. It isn't paused when the player unmounts, so playback
   * can carry on while the card is gone (e.g. across pages) and pick up where it is when the card comes back.
   * Leave out and the player makes its own, which stops when it unmounts.
   */
  audio?: HTMLAudioElement
  /** Length in seconds. With `src` it is read from the file once it loads. */
  duration?: number
  playing?: boolean
  defaultPlaying?: boolean
  onPlayingChange?: (playing: boolean) => void
  /** Previous track. Shown always: within the first 3 seconds it goes back a track, after that it restarts this one. */
  onPrevious?: () => void
  /** Next track. The button is disabled without it. */
  onNext?: () => void
  /** The track reached its end. Playback stops; start the next track here to keep going. */
  onEnded?: () => void
}

/**
 * A now-playing card: cover, title and artist, a seek bar with the time on either side, and
 * previous, play and next. The equalizer beside the title bounces while the track plays.
 */
export function MusicPlayer({
  title,
  artist,
  cover,
  coverAlt = '',
  src,
  audio: audioProp,
  duration: durationProp = 0,
  playing: playingProp,
  defaultPlaying = false,
  onPlayingChange,
  onPrevious,
  onNext,
  onEnded,
  className,
  ...props
}: MusicPlayerProps) {
  const [playing, setPlaying] = useControllableState({ value: playingProp, defaultValue: defaultPlaying, onChange: onPlayingChange })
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

  // A new track starts at the top. A file starts wherever its element is, so a card that comes back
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

  // Read the clock every frame while playing, so the bar moves smoothly instead of in timeupdate's steps.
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

  const seek = (to: number) => {
    const t = Math.min(duration || 0, Math.max(0, to))
    setTime(t)
    if (audio) audio.currentTime = t
  }

  const previous = () => {
    if (time > 3 || !onPrevious) seek(0)
    else onPrevious()
  }

  return (
    <div className={cn('flex w-72 flex-col rounded-cui-card bg-cui-surface p-6 text-cui-fg', className)} {...props}>
      {/* A 192px square, centered, with room around it like a record sleeve on a shelf. */}
      <div className="mx-auto size-48 shrink-0 overflow-hidden rounded-lg bg-cui-fill">
        {typeof cover === 'string' ? (
          <img src={cover} alt={coverAlt} draggable={false} className="size-full object-cover" />
        ) : (
          (cover ?? (
            <div className="flex size-full items-center justify-center text-cui-muted">
              <NoteIcon />
            </div>
          ))
        )}
      </div>

      <div className="mt-6 flex items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate text-[16px] font-bold leading-5">{title}</p>
          {artist && <p className="truncate text-[14px] font-semibold leading-5 text-cui-fg-2">{artist}</p>}
        </div>
        <Equalizer playing={playing} />
      </div>

      <div className="mt-2 flex flex-col gap-2">
        <SeekBar time={time} duration={duration} onSeek={seek} />
        <div className="flex justify-between text-[12px] font-medium leading-4 tabular-nums text-cui-muted">
          <span>{formatTime(time)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      <div className="mt-1 flex items-center justify-center gap-3">
        <ControlButton label="Previous" onClick={previous}>
          <PreviousIcon />
        </ControlButton>
        <button
          type="button"
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={() => {
            // Play at the end starts the track over.
            if (!playing && duration && time >= duration) seek(0)
            setPlaying(!playing)
          }}
          className="flex size-10 items-center justify-center rounded-full bg-cui-primary text-cui-on-primary transition-[scale,background-color] duration-200 ease-cui-spring hover:bg-cui-primary-hover active:scale-90"
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <ControlButton label="Next" onClick={onNext} disabled={!onNext}>
          <NextIcon />
        </ControlButton>
      </div>
    </div>
  )
}

function ControlButton({ label, children, ...props }: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-8 items-center justify-center rounded-full text-cui-fg transition-[scale,background-color,opacity] duration-200 ease-cui-spring hover:bg-cui-fill active:scale-90 disabled:pointer-events-none disabled:opacity-40"
      {...props}
    >
      {children}
    </button>
  )
}

/** Eight dots that rise into bouncing bars while playing. */
function Equalizer({ playing }: { playing: boolean }) {
  return (
    <div aria-hidden className="flex h-3 shrink-0 items-end gap-0.5 pb-1">
      {BARS.map((b, i) => (
        <span
          key={i}
          className="h-0.5 w-0.5 rounded-full bg-cui-muted"
          style={
            playing
              ? ({
                  '--music-player-peak': `${b.peak}px`,
                  animation: `music-player-eq ${b.speed}s ease-in-out ${-i * 0.13}s infinite`,
                } as CSSProperties)
              : undefined
          }
        />
      ))}
    </div>
  )
}

/** The time line. Drag or click anywhere on it; arrows step 5 seconds, Home and End jump to the ends. */
function SeekBar({ time, duration, onSeek }: { time: number; duration: number; onSeek: (t: number) => void }) {
  const track = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const shown = drag ?? time
  const pct = duration ? Math.min(100, (shown / duration) * 100) : 0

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
      aria-valuenow={Math.round(shown)}
      aria-valuetext={`${formatTime(shown)} of ${formatTime(duration)}`}
      data-dragging={drag !== null || undefined}
      className="group flex h-4 cursor-pointer touch-none items-center rounded-full"
      onPointerDown={(e) => {
        if (!duration || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        setDrag(at(e))
      }}
      onPointerMove={(e) => drag !== null && setDrag(at(e))}
      onPointerUp={(e) => {
        if (drag === null) return
        onSeek(at(e))
        setDrag(null)
      }}
      onPointerCancel={() => setDrag(null)}
      onKeyDown={(e: KeyboardEvent) => {
        const move = keys[e.key]
        if (!move || !duration) return
        e.preventDefault()
        onSeek(move(time))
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

function PreviousIcon() {
  return (
    <svg {...icon} fill="currentColor" className="size-4">
      <path d="M18 6.5v11a1 1 0 0 1-1.5.86l-8.5-5.5a1 1 0 0 1 0-1.72l8.5-5.5A1 1 0 0 1 18 6.5Z" />
      <path d="M5 5v14" fill="none" />
    </svg>
  )
}

function NextIcon() {
  return (
    <svg {...icon} fill="currentColor" className="size-4">
      <path d="M6 6.5v11a1 1 0 0 0 1.5.86l8.5-5.5a1 1 0 0 0 0-1.72l-8.5-5.5A1 1 0 0 0 6 6.5Z" />
      <path d="M19 5v14" fill="none" />
    </svg>
  )
}

function NoteIcon() {
  return (
    <svg {...icon} fill="none" className="size-12">
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  )
}
