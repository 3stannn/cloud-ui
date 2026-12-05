// Docs for Music Player: the live demo and its entry on the Components page. Not part of what gets copied.
import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import type { ComponentEntry } from '@/docs/entries'
import { MusicPlayer } from './music-player'

// Made-up tracks with abstract gray covers. No audio files: the player runs its silent clock over `duration`.
const tracks: { title: string; artist: string; duration: number; cover?: ReactNode; src?: string }[] = [
  {
    title: 'Slow Weather',
    artist: 'Nora Vale',
    duration: 256,
    cover: (
      <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
        <defs>
          <radialGradient id="mp-a" cx="30%" cy="25%" r="90%">
            <stop offset="0" stopColor="#e8e8ec" />
            <stop offset="1" stopColor="#2a2a30" />
          </radialGradient>
        </defs>
        <rect width="100" height="100" fill="url(#mp-a)" />
        <circle cx="62" cy="62" r="26" fill="#0b0b0f" opacity="0.85" />
        <circle cx="62" cy="62" r="10" fill="#f4f4f6" opacity="0.9" />
      </svg>
    ),
  },
  {
    title: 'Paper Moons',
    artist: 'The Quiet Hours',
    duration: 198,
    cover: (
      <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
        <rect width="100" height="100" fill="#d9d9de" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x="0" y={i * 17} width="100" height="9" fill="#0b0b0f" opacity={0.15 + i * 0.14} />
        ))}
        <circle cx="50" cy="44" r="20" fill="#f4f4f6" />
      </svg>
    ),
  },
  {
    title: 'Glasshouse',
    artist: 'Mika Ono, Ash Lowe',
    duration: 231,
    cover: (
      <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
        <rect width="100" height="100" fill="#18181e" />
        <path d="M0 100 L50 30 L100 100 Z" fill="#6b6b75" />
        <path d="M20 100 L60 48 L100 100 Z" fill="#c9c9d1" />
        <circle cx="76" cy="24" r="8" fill="#f4f4f6" />
      </svg>
    ),
  },
]

// Your own song for trying the player locally: drop sao-paulo.mp3 and sao-paulo.jpg into /local-media
// (git-ignored, never shipped). Without them the demo plays only the made-up tracks above.
const localMedia = import.meta.glob<string>('/local-media/sao-paulo.{mp3,jpg}', { eager: true, query: '?url', import: 'default' })
const localSrc = localMedia['/local-media/sao-paulo.mp3']
const localCover = localMedia['/local-media/sao-paulo.jpg']
if (localSrc) {
  tracks.unshift({
    title: 'São Paulo',
    artist: 'The Weeknd, Anitta',
    duration: 0,
    src: localSrc,
    cover: localCover ? <img src={localCover} alt="" draggable={false} className="size-full object-cover" /> : undefined,
  })
}

// What's playing lives out here, not in the card, so it carries on when you change pages: the site swaps
// pages without reloading, and one shared <audio> keeps playing while no card is on screen.
const player = {
  index: 0,
  playing: false,
  /** Cards on screen. With none, the store moves to the next track itself when a file ends. */
  mounted: 0,
  audio: typeof Audio === 'undefined' ? undefined : Object.assign(new Audio(), { preload: 'metadata' }),
  listeners: new Set<() => void>(),
  snapshot: { index: 0, playing: false },
  set(next: Partial<{ index: number; playing: boolean }>) {
    Object.assign(player, next)
    player.snapshot = { index: player.index, playing: player.playing }
    player.listeners.forEach((l) => l())
  },
}

player.audio?.addEventListener('ended', () => {
  if (player.mounted) return // the card's onEnded moves on
  // No card to show it: go on to the next track that has a file, and play it here.
  for (let step = 1; step <= tracks.length; step++) {
    const i = (player.index + step) % tracks.length
    const src = tracks[i].src
    if (!src) continue
    player.set({ index: i, playing: true })
    player.audio!.src = src
    player.audio!.play().catch(() => player.set({ playing: false }))
    return
  }
  player.set({ playing: false })
})

function usePlayer() {
  const state = useSyncExternalStore(
    (l) => {
      player.listeners.add(l)
      return () => player.listeners.delete(l)
    },
    () => player.snapshot,
  )
  useEffect(() => {
    player.mounted++
    return () => {
      player.mounted--
    }
  }, [])
  return state
}

function MusicPlayerDemo() {
  const { index, playing } = usePlayer()
  const track = tracks[index]
  const go = (step: number) => player.set({ index: (player.index + step + tracks.length) % tracks.length })
  return (
    <MusicPlayer
      {...track}
      audio={player.audio}
      playing={playing}
      onPlayingChange={(p) => player.set({ playing: p })}
      onPrevious={() => go(-1)}
      onNext={() => go(1)}
      onEnded={() => {
        go(1)
        player.set({ playing: true })
      }}
    />
  )
}

/** The card on the Components page: the same player, full size, cropped by the card's bottom edge. */
function MusicPlayerThumb() {
  return (
    <div className="h-32">
      <MusicPlayerDemo />
    </div>
  )
}

const musicPlayer: ComponentEntry = {
  id: 'music-player',
  name: 'Music Player',
  category: 'Display',
  file: 'components/music-player/music-player.tsx',
  description:
    'A now-playing card with cover, title and artist, a seek bar you can drag or step with the arrow keys, and previous, play and next. The equalizer beside the title rises from dots into bouncing bars while the track plays.',
  options: [],
  Demo: MusicPlayerDemo,
  Thumb: MusicPlayerThumb,
  usage: () => `import { useState } from 'react'
import { MusicPlayer } from '@/components/music-player/music-player'

const [index, setIndex] = useState(0)
const track = tracks[index]

<MusicPlayer
  title={track.title}
  artist={track.artist}
  cover={track.cover}
  src={track.src}
  onPrevious={() => setIndex((i) => Math.max(0, i - 1))}
  onNext={() => setIndex((i) => Math.min(tracks.length - 1, i + 1))}
  onEnded={() => setIndex((i) => Math.min(tracks.length - 1, i + 1))}
/>`,
}

export default musicPlayer
