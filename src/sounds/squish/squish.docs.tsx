// Docs for Squish: its entry in the docs (played by the icons on the Icons page). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { squish, SQUISH_DEFAULTS } from './squish'

const entry: SoundEntry = {
  id: 'squish',
  name: 'Squish',
  category: 'Actions',
  description: 'A soft silicone key giving under a fingertip, round and muted, bending up for on and down for off.',
  trigger: 'Press an icon to hear it.',
  specs: [
    { label: 'Length', value: ms(SQUISH_DEFAULTS.duration) },
    { label: 'Material', value: 'Silicone' },
  ],
  file: 'sounds/squish/squish.ts',
  sound: squish,
}

export default entry
