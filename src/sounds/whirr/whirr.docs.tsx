// Docs for Whirr: its entry in the docs (played by the Receipt Printer card). Not part of what gets copied.
import { hz, ms, type SoundEntry } from '@/docs/entries'
import { whirr, WHIRR_DEFAULTS } from './whirr'

const entry: SoundEntry = {
  id: 'whirr',
  name: 'Whirr',
  category: 'Progress',
  description: 'A small printer motor spinning up, running and stopping as paper slides out over the head, for one push of a paper feed.',
  trigger: 'Print a receipt on the Receipt Printer to hear it.',
  specs: [
    { label: 'Length', value: ms(WHIRR_DEFAULTS.duration) },
    { label: 'Pitch', value: hz(WHIRR_DEFAULTS.rate) },
  ],
  file: 'sounds/whirr/whirr.ts',
  sound: whirr,
}

export default entry
