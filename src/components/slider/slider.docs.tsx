// Docs for Slider: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { playSlider } from '@/sounds/slider/slider'
import { Slider, type SliderProps } from './slider'

function SliderDemo({ options }: { options: OptionValues }) {
  return (
    <Slider
      label="Volume"
      defaultValue={48}
      size={options.size as SliderProps['size']}
      onTickChange={(lit, ticks) => playSlider({ position: lit / ticks })}
    />
  )
}

/** The card on the Components page: fewer bars, so it sits inside the card with room around it. */
function SliderThumb() {
  return <Slider label="Volume" defaultValue={48} ticks={24} onTickChange={(lit, ticks) => playSlider({ position: lit / ticks })} />
}

const slider: ComponentEntry = {
  id: 'slider',
  name: 'Slider',
  category: 'Controls',
  file: 'components/slider/slider.tsx',
  description: 'A stepped slider drawn as a row of bars. Each bar ticks as it lights up, rising in pitch with the value.',
  options: [
    {
      id: 'size',
      label: 'Size',
      default: 'md',
      choices: [
        { value: 'sm', label: 'Small' },
        { value: 'md', label: 'Medium' },
        { value: 'lg', label: 'Large' },
      ],
    },
  ],
  sound: 'slider',
  Demo: SliderDemo,
  Thumb: SliderThumb,
  usage: (values) =>
    `import { Slider } from '@/components/slider/slider'
import { playSlider } from '@/sounds/slider/slider'

<Slider
  label="Volume"
  defaultValue={48}${attrs(slider, values).replace(/^ /, '\n  ')}
  onTickChange={(lit, ticks) => playSlider({ position: lit / ticks })}
/>`,
}

export default slider
