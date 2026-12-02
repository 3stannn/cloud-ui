// Docs for Puff: its entry in the docs (played by the Cloud Buddy). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { puff, PUFF_DEFAULTS } from './puff'

const entry: SoundEntry = {
  id: 'puff',
  name: 'Puff',
  category: 'Movement',
  description: 'A soft breath of air that bursts and falls away as something scatters, or swells and stops short as it gathers.',
  trigger: 'Shake your cursor at the Cloud Buddy to hear it.',
  specs: [
    { label: 'Length', value: ms(PUFF_DEFAULTS.duration) },
    { label: 'Material', value: 'Air' },
  ],
  file: 'sounds/puff/puff.ts',
  sound: puff,
}

export default entry
