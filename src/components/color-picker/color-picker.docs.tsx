// Docs for Color Picker: the live demo and its entry on the Components page. Not part of what gets copied.
import type { ComponentEntry } from '@/docs/entries'
import { playThud } from '@/sounds/thud/thud'
import { playLift } from '@/sounds/lift/lift'
import { ColorPicker } from './color-picker'

function ColorPickerDemo() {
  return (
    // Taller than the preview's own padding allows for, so it gets room to clear the Full screen and theme buttons.
    <ColorPicker
      label="Accent"
      defaultValue="#1F6EF0"
      onDragStart={() => playLift()}
      onDragEnd={() => playThud()}
      className="my-8"
    />
  )
}

/**
 * The card on the Components page: the picker at full size, set low so the card's edge crops it.
 * The box is shorter than the picker, so centering it in the card puts the picker's top near the
 * card's top and the rest runs off the bottom.
 */
function ColorPickerThumb() {
  return (
    <div className="h-32">
      <ColorPicker label="Accent" defaultValue="#1F6EF0" onDragStart={() => playLift()} onDragEnd={() => playThud()} />
    </div>
  )
}

const colorPicker: ComponentEntry = {
  id: 'color-picker',
  name: 'Color Picker',
  category: 'Forms',
  file: 'components/color-picker/color-picker.tsx',
  description: 'Pick a color by dragging across the area and the hue bar. Pressing picks it up with a light knock, and letting go sets it down with a soft thud.',
  options: [],
  sound: ['lift', 'thud'],
  Demo: ColorPickerDemo,
  Thumb: ColorPickerThumb,
  usage: () =>
    `import { ColorPicker } from '@/components/color-picker/color-picker'
import { playThud } from '@/sounds/thud/thud'
import { playLift } from '@/sounds/lift/lift'

<ColorPicker
  label="Accent"
  defaultValue="#1F6EF0"
  onDragStart={() => playLift()}
  onDragEnd={() => playThud()}
/>`,
}

export default colorPicker
