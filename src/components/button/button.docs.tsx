// Docs for Button: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { playClick } from '@/sounds/click/click'
import { Button, type ButtonProps } from './button'

function ButtonDemo({ options }: { options: OptionValues }) {
  return (
    <Button size={options.size as ButtonProps['size']} variant={options.variant as ButtonProps['variant']} shape={options.shape as ButtonProps['shape']} onClick={() => playClick()}>
      Continue
    </Button>
  )
}

const button: ComponentEntry = {
  id: 'button',
  name: 'Button',
  category: 'Actions',
  file: 'components/button/button.tsx',
  description: 'A solid button that squeezes slightly when pressed.',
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
      default: 'solid',
      choices: [
        { value: 'solid', label: 'Solid' },
        { value: 'soft', label: 'Soft' },
        { value: 'outline', label: 'Outline' },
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
  sound: 'click',
  Demo: ButtonDemo,
  usage: (values) => `import { Button } from '@/components/button/button'
import { playClick } from '@/sounds/click/click'

<Button${attrs(button, values)} onClick={() => playClick()}>Continue</Button>`,
}

export default button
