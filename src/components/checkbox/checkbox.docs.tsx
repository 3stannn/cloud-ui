// Docs for Checkbox: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Checkbox, type CheckboxProps } from './checkbox'

function CheckboxDemo({ options }: { options: OptionValues }) {
  return (
    <Checkbox defaultChecked size={options.size as CheckboxProps['size']}>
      Remember me
    </Checkbox>
  )
}

const checkbox: ComponentEntry = {
  id: 'checkbox',
  name: 'Checkbox',
  category: 'Forms',
  file: 'components/checkbox/checkbox.tsx',
  description: 'A square checkbox. The check draws itself in when ticked.',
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
  Demo: CheckboxDemo,
  usage: (values) => `import { Checkbox } from '@/components/checkbox/checkbox'\n\n<Checkbox defaultChecked${attrs(checkbox, values)}>Remember me</Checkbox>`,
}

export default checkbox
