// Docs for Buzz: its entry in the docs (played by the OTP Input card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { buzz, BUZZ_DEFAULTS } from './buzz'

const entry: SoundEntry = {
  id: 'buzz',
  name: 'Buzz',
  category: 'Feedback',
  description: 'Two dull knocks into a padded stop, falling a step, for something that was rejected.',
  trigger: 'Enter a wrong code to hear it.',
  specs: [
    { label: 'Length', value: ms(BUZZ_DEFAULTS.duration + BUZZ_DEFAULTS.gap) },
    { label: 'Material', value: 'Rubber on wood' },
  ],
  file: 'sounds/buzz/buzz.ts',
  sound: buzz,
}

export default entry
