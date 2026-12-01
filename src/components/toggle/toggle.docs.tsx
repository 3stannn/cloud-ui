// Docs for Toggle: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Toggle, type ToggleProps } from './toggle'

function ToggleDemo({ options }: { options: OptionValues }) {
  return <Toggle aria-label="Notifications" defaultChecked size={options.size as ToggleProps['size']} />
}

const toggle: ComponentEntry = {
  id: 'toggle',
  name: 'Toggle',
  category: 'Controls',
  file: 'components/toggle/toggle.tsx',
  description: 'An on/off switch. The thumb stretches while pressed and springs across on release.',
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
  Demo: ToggleDemo,
  usage: (values) => `import { Toggle } from '@/components/toggle/toggle'\n\n<Toggle aria-label="Notifications" defaultChecked${attrs(toggle, values)} />`,
}

export default toggle
