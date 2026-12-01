// Docs for Pop: its entry in the docs (played by the Like Button card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { pop, POP_DEFAULTS } from './pop'

const entry: SoundEntry = {
  id: 'pop',
  name: 'Pop',
  category: 'Feedback',
  description: 'A small bubble bursting at the surface of water, soft and round, then fading, for liking something.',
  trigger: 'Press the heart to hear it.',
  specs: [
    { label: 'Length', value: ms(POP_DEFAULTS.duration) },
    { label: 'Material', value: 'Water' },
  ],
  file: 'sounds/pop/pop.ts',
  sound: pop,
}

export default entry
