// Docs for Thock: its entry in the docs (played by the Rolling Counter card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { thock, THOCK_DEFAULTS } from './thock'

const entry: SoundEntry = {
  id: 'thock',
  name: 'Thock',
  category: 'Actions',
  description: 'A deep, muted keystroke, like a lubed switch bottoming out, for stepping a value up or down.',
  trigger: 'Press − or + to hear it.',
  specs: [
    { label: 'Length', value: ms(THOCK_DEFAULTS.duration) },
    { label: 'Material', value: 'PBT and foam' },
  ],
  file: 'sounds/thock/thock.ts',
  sound: thock,
}

export default entry
