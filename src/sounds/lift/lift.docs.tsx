// Docs for Lift: its entry in the docs (played by the Color Picker card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { lift, LIFT_DEFAULTS } from './lift'

const entry: SoundEntry = {
  id: 'lift',
  name: 'Lift',
  category: 'Movement',
  description: "A light, rounded knock, like a felt-tipped peg picked up off wood. The thud's partner, for picking something up to drag.",
  trigger: 'Press on the color area or the hue to hear it.',
  specs: [
    { label: 'Length', value: ms(LIFT_DEFAULTS.duration) },
    { label: 'Material', value: 'Felt on wood' },
  ],
  file: 'sounds/lift/lift.ts',
  sound: lift,
}

export default entry
