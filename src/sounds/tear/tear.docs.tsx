// Docs for Tear: its entry in the docs (played by the Ticket card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { tear, TEAR_DEFAULTS } from './tear'

const entry: SoundEntry = {
  id: 'tear',
  name: 'Tear',
  category: 'Movement',
  description: 'A quick, dry rip along a perforation that speeds up and ends on a snap, for something torn off.',
  trigger: 'Tear the Ticket apart to hear it.',
  specs: [
    { label: 'Length', value: ms(TEAR_DEFAULTS.duration) },
    { label: 'Material', value: 'Card stock' },
  ],
  file: 'sounds/tear/tear.ts',
  sound: tear,
}

export default entry
