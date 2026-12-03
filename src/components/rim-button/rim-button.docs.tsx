// Docs for Rim Button: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { playClick } from '@/sounds/click/click'
import { RimButton, type RimButtonProps } from './rim-button'

function RimButtonDemo({ options }: { options: OptionValues }) {
  return (
    <RimButton size={options.size as RimButtonProps['size']} shape={options.shape as RimButtonProps['shape']} onClick={() => playClick()}>
      Click me
    </RimButton>
  )
}

const rimButton: ComponentEntry = {
  id: 'rim-button',
  name: 'Rim Button',
  category: 'Actions',
  file: 'components/rim-button/rim-button.tsx',
  description: 'A dark button lit from above, with a bright top rim that sinks in when pressed.',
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
      id: 'shape',
      label: 'Shape',
      default: 'rounded',
      choices: [
        { value: 'rounded', label: 'Rounded' },
        { value: 'pill', label: 'Pill' },
      ],
    },
  ],
  sound: 'click',
  Demo: RimButtonDemo,
  usage: (values) => `import { RimButton } from '@/components/rim-button/rim-button'
import { playClick } from '@/sounds/click/click'

<RimButton${attrs(rimButton, values)} onClick={() => playClick()}>Click me</RimButton>`,
}

export default rimButton
