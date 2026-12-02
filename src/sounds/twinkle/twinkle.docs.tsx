// Docs for Twinkle: its entry in the docs (played by the Rating card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { twinkle, TWINKLE_DEFAULTS } from './twinkle'

const entry: SoundEntry = {
  id: 'twinkle',
  name: 'Twinkle',
  category: 'Selection',
  description: 'Music box tines plucked in a rising run, one note per star, so a rating climbs higher and rings brighter the more stars it gets.',
  trigger: 'Pick a star to hear it.',
  specs: [
    { label: 'Length', value: ms(TWINKLE_DEFAULTS.gap * 4 + TWINKLE_DEFAULTS.duration) },
    { label: 'Material', value: 'Steel tines' },
  ],
  file: 'sounds/twinkle/twinkle.ts',
  sound: twinkle,
}

export default entry
