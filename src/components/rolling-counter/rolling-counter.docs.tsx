// Docs for Rolling Counter: the live demo and its entry on the Components page. Not part of what gets copied.
import type { ComponentEntry, OptionValues } from '@/docs/entries'
import { playThock } from '@/sounds/thock/thock'
import { RollingCounter, type RollingCounterProps } from './rolling-counter'

/** The picked options as props. */
function props(options: OptionValues) {
  return {
    fill: options.fill as RollingCounterProps['fill'],
    stroke: options.stroke === 'on',
    blur: Number(options.blur),
    corner: Number(options.corner),
  }
}

function RollingCounterDemo({ options }: { options: OptionValues }) {
  return (
    <RollingCounter
      label="Quantity"
      defaultValue={95}
      {...props(options)}
      onValueChange={(_, direction) => playThock({ pitch: direction })}
    />
  )
}

const choices = (values: string[], unit = '') => values.map((v) => ({ value: v, label: `${v}${unit}` }))

const rollingCounter: ComponentEntry = {
  id: 'rolling-counter',
  name: 'Rolling Counter',
  category: 'Controls',
  file: 'components/rolling-counter/rolling-counter.tsx',
  description: 'A number with − and + either side. Each digit rolls on its own, ones first, with a little blur and bounce, and every step thocks.',
  options: [
    {
      id: 'fill',
      label: 'Fill',
      default: 'soft',
      choices: [
        { value: 'soft', label: 'Soft' },
        { value: 'solid', label: 'Solid' },
      ],
    },
    {
      id: 'stroke',
      label: 'Stroke',
      default: 'off',
      choices: [
        { value: 'off', label: 'Off' },
        { value: 'on', label: 'On' },
      ],
    },
    { id: 'blur', label: 'Blur', default: '50', choices: choices(['0', '50', '100']) },
    { id: 'corner', label: 'Corner', default: '16', choices: choices(['12', '16', '24'], 'px') },
  ],
  sound: 'thock',
  Demo: RollingCounterDemo,
  usage: (values) => {
    const p = props(values)
    const defaults = { fill: 'soft', stroke: false, blur: 50, corner: 16 }
    const extra = Object.entries(p)
      .filter(([k, v]) => v !== defaults[k as keyof typeof defaults])
      .map(([k, v]) => (typeof v === 'string' ? `\n  ${k}="${v}"` : v === true ? `\n  ${k}` : `\n  ${k}={${v}}`))
      .join('')
    return `import { RollingCounter } from '@/components/rolling-counter/rolling-counter'
import { playThock } from '@/sounds/thock/thock'

<RollingCounter
  label="Quantity"
  defaultValue={95}${extra}
  onValueChange={(value, direction) => playThock({ pitch: direction })}
/>`
  },
}

export default rollingCounter
