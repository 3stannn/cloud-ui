// Docs for Input: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Input, type InputProps } from './input'

function InputDemo({ options }: { options: OptionValues }) {
  return (
    <Input
      aria-label="Email"
      type="email"
      placeholder="you@example.com"
      size={options.size as InputProps['size']}
      variant={options.variant as InputProps['variant']}
    />
  )
}

const input: ComponentEntry = {
  id: 'input',
  name: 'Input',
  category: 'Forms',
  file: 'components/input/input.tsx',
  description: 'A single-line text field with a soft halo on focus.',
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
  ],
  Demo: InputDemo,
  usage: (values) =>
    `import { Input } from '@/components/input/input'\n\n<Input aria-label="Email" type="email" placeholder="you@example.com"${attrs(input, values)} />`,
}

export default input
