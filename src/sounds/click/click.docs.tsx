// Docs for Click: its entry in the docs (played by the Button card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { click, CLICK_DEFAULTS } from './click'

const entry: SoundEntry = {
  id: 'click',
  name: 'Click',
  category: 'Selection',
  description: 'A quiet tap on hardwood, like a fingertip on a maple key, for picking an item.',
  trigger: 'Press the button to hear it.',
  specs: [
    { label: 'Length', value: ms(CLICK_DEFAULTS.duration) },
    { label: 'Material', value: 'Maple' },
  ],
  file: 'sounds/click/click.ts',
  sound: click,
}

export default entry
