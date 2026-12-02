// Docs for Number Field: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { playThock } from '@/sounds/thock/thock'
import { NumberField, type NumberFieldProps } from './number-field'

const formats: Record<string, { props: Partial<NumberFieldProps>; code: string }> = {
  plain: { props: { defaultValue: 2, min: 0, max: 99 }, code: 'defaultValue={2} min={0} max={99}' },
  currency: {
    props: { defaultValue: 25, min: 0, step: 5, format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } },
    code: "defaultValue={25} min={0} step={5} format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}",
  },
  percent: {
    props: { defaultValue: 0.5, min: 0, max: 1, step: 0.05, format: { style: 'percent' } },
    code: "defaultValue={0.5} min={0} max={1} step={0.05} format={{ style: 'percent' }}",
  },
}

function NumberFieldDemo({ options }: { options: OptionValues }) {
  return (
    <NumberField
      key={options.format}
      label="Quantity"
      {...formats[options.format].props}
      size={options.size as NumberFieldProps['size']}
      variant={options.variant as NumberFieldProps['variant']}
      onValueChange={(_, direction) => playThock({ pitch: direction })}
    />
  )
}

const numberField: ComponentEntry = {
  id: 'number-field',
  name: 'Number Field',
  category: 'Forms',
  file: 'components/number-field/number-field.tsx',
  description: 'A number input with minus and plus. Hold a button to keep counting; arrows step, Shift steps by ten, and every step thocks.',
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
    {
      id: 'variant',
      label: 'Style',
      default: 'soft',
      choices: [
        { value: 'soft', label: 'Soft' },
        { value: 'outline', label: 'Outline' },
      ],
    },
    {
      id: 'format',
      label: 'Format',
      default: 'plain',
      choices: [
        { value: 'plain', label: 'Number' },
        { value: 'currency', label: 'Currency' },
        { value: 'percent', label: 'Percent' },
      ],
    },
  ],
  sound: 'thock',
  Demo: NumberFieldDemo,
  usage: (values) => {
    const a = attrs({ options: numberField.options.filter((o) => o.id !== 'format') }, values)
    return `import { NumberField } from '@/components/number-field/number-field'
import { playThock } from '@/sounds/thock/thock'

<NumberField
  label="Quantity" ${formats[values.format].code}${a}
  onValueChange={(value, direction) => playThock({ pitch: direction })}
/>`
  },
}

export default numberField
