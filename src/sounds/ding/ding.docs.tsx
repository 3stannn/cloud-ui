// Docs for Ding: its entry in the docs (played by the OTP Input card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { ding, DING_DEFAULTS } from './ding'

const entry: SoundEntry = {
  id: 'ding',
  name: 'Ding',
  category: 'Feedback',
  description: 'Two light strikes on a small metal bar, rising a fifth, for something that was accepted.',
  trigger: 'Enter the right code to hear it.',
  specs: [
    { label: 'Length', value: ms(DING_DEFAULTS.duration + DING_DEFAULTS.gap) },
    { label: 'Material', value: 'Aluminium bar' },
  ],
  file: 'sounds/ding/ding.ts',
  sound: ding,
}

export default entry
