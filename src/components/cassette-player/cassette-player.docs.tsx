// Docs for Cassette Player: the live demo and its entry on the Components page. Not part of what gets copied.
import type { ComponentEntry } from '@/docs/entries'
import { playDeck } from '@/sounds/deck/deck'
import { CassettePlayer } from './cassette-player'

// A made-up tape. No audio file: the player runs its silent clock over `duration`.
const tape: { title: string; artist: string; code: string; duration?: number; src?: string } = {
  title: 'Slow Static',
  artist: 'The Quiet Hours',
  code: 'QH-014',
  duration: 214,
}

// Your own song for trying the player locally, the same one the Music Player plays: drop sao-paulo.mp3
// into /local-media (git-ignored, never shipped). Without it the demo plays the made-up tape above.
const localMedia = import.meta.glob<string>('/local-media/sao-paulo.mp3', { eager: true, query: '?url', import: 'default' })
const localSrc = localMedia['/local-media/sao-paulo.mp3']
if (localSrc) Object.assign(tape, { title: 'São Paulo', artist: 'The Weeknd, Anitta', duration: 0, src: localSrc })

/** The tape as it always looks: black with a white label, on a light page or a dark one. The deck's keys clunk as it plays, stops and rewinds. */
function CassettePlayerDemo() {
  return (
    <CassettePlayer
      {...tape}
      onPlayingChange={(playing) => playDeck({ key: playing ? 'play' : 'stop' })}
      onRewind={(run) => playDeck({ key: 'rewind', run })}
    />
  )
}

/** The card on the Components page: the same tape, full size, cropped by the card's bottom edge. */
function CassettePlayerThumb() {
  return (
    <div className="h-32">
      <CassettePlayerDemo />
    </div>
  )
}

const cassettePlayer: ComponentEntry = {
  id: 'cassette-player',
  name: 'Cassette Player',
  category: 'Display',
  file: 'components/cassette-player/cassette-player.tsx',
  description:
    'A cassette that plays. Through its window the hubs turn while the tape runs, and the tape winds from one spool onto the other as the track goes on. Drag the seek bar and the reels wind with it; rewind runs the whole tape back to the start.',
  options: [],
  sound: 'deck',
  Demo: CassettePlayerDemo,
  Thumb: CassettePlayerThumb,
  usage: () => `import { CassettePlayer } from '@/components/cassette-player/cassette-player'
import { playDeck } from '@/sounds/deck/deck'

<CassettePlayer
  title="Slow Static"
  artist="The Quiet Hours"
  code="QH-014"
  src="/audio/slow-static.mp3"
  onPlayingChange={(playing) => playDeck({ key: playing ? 'play' : 'stop' })}
  onRewind={(run) => playDeck({ key: 'rewind', run })}
/>`,
}

export default cassettePlayer
