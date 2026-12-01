// Docs for Thud: its entry in the docs (played by the Color Picker card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { thud, THUD_DEFAULTS } from './thud'

const entry: SoundEntry = {
  id: 'thud',
  name: 'Thud',
  category: 'Movement',
  description: 'A soft, low knock, like a felt-tipped peg set down on wood, for letting go of a drag.',
  trigger: 'Let go of the color area or the hue to hear it.',
  specs: [
    { label: 'Length', value: ms(THUD_DEFAULTS.duration) },
    { label: 'Material', value: 'Felt on wood' },
  ],
  file: 'sounds/thud/thud.ts',
  sound: thud,
}

export default entry
