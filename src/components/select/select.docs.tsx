// Docs for Select: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { playHover } from '@/sounds/hover/hover'
import { Select, type SelectProps } from './select'

const regions = [
  { value: 'iad', label: 'Washington, D.C.', description: 'us-east-1' },
  { value: 'sfo', label: 'San Francisco', description: 'us-west-1' },
  { value: 'fra', label: 'Frankfurt', description: 'eu-central-1' },
  { value: 'sin', label: 'Singapore', description: 'ap-southeast-1' },
  { value: 'syd', label: 'Sydney', description: 'ap-southeast-2', disabled: true },
]

function SelectDemo({ options }: { options: OptionValues }) {
  const multiple = options.mode === 'multiple'
  const common = {
    label: multiple ? 'Regions' : 'Region',
    description: multiple ? 'Pick every region you deploy to.' : 'Where your project runs.',
    options: regions,
    size: options.size as SelectProps['size'],
    variant: options.variant as SelectProps['variant'],
    onHighlightChange: () => playHover(),
  }
  return (
    multiple ? <Select key="m" multiple defaultValue={['iad', 'fra']} {...common} /> : <Select key="s" defaultValue="iad" {...common} />
  )
}

const select: ComponentEntry = {
  id: 'select',
  name: 'Select',
  category: 'Forms',
  file: 'components/select/select.tsx',
  description: 'A labeled field that opens a list to pick one or many from, with hints under each option and a check that springs in.',
  options: [
    {
      id: 'mode',
      label: 'Pick',
      default: 'single',
      choices: [
        { value: 'single', label: 'One' },
        { value: 'multiple', label: 'Many' },
      ],
    },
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
  sound: 'hover',
  overlay: 240,
  Demo: SelectDemo,
  usage: (values) => {
    const multiple = values.mode === 'multiple'
    const a = attrs({ options: select.options.filter((o) => o.id !== 'mode') }, values)
    return `import { Select } from '@/components/select/select'
import { playHover } from '@/sounds/hover/hover'

const regions = [
${regions.map((r) => `  { value: '${r.value}', label: '${r.label}', description: '${r.description}'${r.disabled ? ', disabled: true' : ''} },`).join('\n')}
]

<Select
  label="${multiple ? 'Regions' : 'Region'}"
  description="${multiple ? 'Pick every region you deploy to.' : 'Where your project runs.'}"
  options={regions}${multiple ? "\n  multiple\n  defaultValue={['iad', 'fra']}" : '\n  defaultValue="iad"'}${a.replace(/ (?=\w+=)/g, '\n  ')}
  onHighlightChange={() => playHover()}
/>`
  },
}

export default select
