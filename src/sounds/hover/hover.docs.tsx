// Docs for Hover: its entry in the docs (played by the Dropdown card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { hover, HOVER_DEFAULTS } from './hover'

const entry: SoundEntry = {
  id: 'hover',
  name: 'Hover',
  category: 'Navigation',
  description: 'A soft wooden tap through felt, for pointing at something you can press.',
  trigger: 'Move the pointer down the list to hear it.',
  specs: [
    { label: 'Length', value: ms(HOVER_DEFAULTS.duration) },
    { label: 'Material', value: 'Felt on wood' },
  ],
  file: 'sounds/hover/hover.ts',
  sound: hover,
}

export default entry
