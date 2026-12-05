// Docs for Tick: its entry in the docs (played by the Chain of Thought card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { tick, TICK_DEFAULTS } from './tick'

const entry: SoundEntry = {
  id: 'tick',
  name: 'Tick',
  category: 'Progress',
  description: 'A soft, rounded lift, a small felt-tipped peg raised off a wooden table, for a step checked off.',
  trigger: 'Watch a Chain of Thought step finish to hear it.',
  specs: [
    { label: 'Length', value: ms(TICK_DEFAULTS.duration) },
    { label: 'Material', value: 'Felt on wood' },
  ],
  file: 'sounds/tick/tick.ts',
  sound: tick,
}

export default entry
