// Docs for Flap: its entry in the docs (played by the Flip Clock card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { flap, FLAP_DEFAULTS } from './flap'

const entry: SoundEntry = {
  id: 'flap',
  name: 'Flap',
  category: 'Movement',
  description: 'A short, papery clack, like a split-flap leaf dropping onto the one below, for a value that flips over.',
  trigger: 'Watch the Flip Clock turn over to hear it.',
  specs: [
    { label: 'Length', value: ms(FLAP_DEFAULTS.duration) },
    { label: 'Material', value: 'Card on plastic' },
  ],
  file: 'sounds/flap/flap.ts',
  sound: flap,
}

export default entry
