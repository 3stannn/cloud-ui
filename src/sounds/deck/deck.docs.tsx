// Docs for Deck: its entry in the docs (played by the Cassette Player card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { deck } from './deck'

const entry: SoundEntry = {
  id: 'deck',
  name: 'Deck',
  category: 'Actions',
  description:
    "A cassette deck's keys: a heavy clunk as play goes down, a lighter clack as it springs up, and rewind's motor winding the tape back before the key pops up.",
  trigger: 'Play, pause or rewind the Cassette Player to hear it.',
  specs: [
    { label: 'Rewind', value: `up to ${ms(1.2)}` },
    { label: 'Material', value: 'Plastic and steel' },
  ],
  file: 'sounds/deck/deck.ts',
  // Heard on its own, it plays the play key.
  sound: deck,
}

export default entry
