// Docs for SegmentedControl: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { SegmentedControl, type SegmentedControlProps } from './segmented-control'

const billing = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'year', label: 'Year' },
]

function SegmentedControlDemo({ options }: { options: OptionValues }) {
  return (
    <SegmentedControl
      label="Billing period"
      options={billing}
      defaultValue="monthly"
      size={options.size as SegmentedControlProps['size']}
      variant={options.variant as SegmentedControlProps['variant']}
      shape={options.shape as SegmentedControlProps['shape']}
    />
  )
}

const segmentedControl: ComponentEntry = {
  id: 'segmented-control',
  name: 'Segmented Control',
  category: 'Controls',
  file: 'components/segmented-control/segmented-control.tsx',
  description: 'Pick one of a few options side by side. A raised pill glides to the one you pick.',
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
      label: 'Variant',
      default: 'soft',
      choices: [
        { value: 'soft', label: 'Soft' },
        { value: 'ghost', label: 'Ghost' },
      ],
    },
    {
      id: 'shape',
      label: 'Shape',
      default: 'rounded',
      choices: [
        { value: 'rounded', label: 'Rounded' },
        { value: 'pill', label: 'Pill' },
      ],
    },
  ],
  Demo: SegmentedControlDemo,
  usage: (values) =>
    `import { SegmentedControl } from '@/components/segmented-control/segmented-control'

<SegmentedControl
  label="Billing period"
  defaultValue="monthly"${attrs(segmentedControl, values).replace(/ (\w+=)/g, '\n  $1')}
  options={[
    { value: 'monthly', label: 'Monthly' },
    { value: 'year', label: 'Year' },
  ]}
/>`,
}

export default segmentedControl
