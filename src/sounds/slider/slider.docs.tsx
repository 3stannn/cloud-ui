// Docs for Slider: its entry in the docs (played by the Slider card). Not part of what gets copied.
import { ms, type SoundEntry } from '@/docs/entries'
import { slider, SLIDER_DEFAULTS } from './slider'

const entry: SoundEntry = {
  id: 'slider',
  name: 'Slider',
  category: 'Movement',
  description: 'A small brass detent that travels between your speakers with the value, for dragging a stepped slider.',
  trigger: 'Drag across the bars to hear it travel.',
  specs: [
    { label: 'Length', value: ms(SLIDER_DEFAULTS.duration) },
    { label: 'Material', value: 'Brass' },
  ],
  file: 'sounds/slider/slider.ts',
  sound: slider,
}

export default entry
