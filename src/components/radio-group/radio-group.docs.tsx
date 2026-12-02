// Docs for Radio Group: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { RadioGroup, type RadioGroupProps } from './radio-group'

const plans = [
  { value: 'hobby', label: 'Hobby', description: 'For side projects. Free forever.' },
  { value: 'pro', label: 'Pro', description: 'For teams shipping every week.' },
  { value: 'enterprise', label: 'Enterprise', description: 'For companies that need SSO and audit logs.' },
]

function RadioGroupDemo({ options }: { options: OptionValues }) {
  const described = options.description === 'yes'
  return (
    <RadioGroup
      label="Plan"
      defaultValue="pro"
      options={described ? plans : plans.map(({ value, label }) => ({ value, label }))}
      size={options.size as RadioGroupProps['size']}
      orientation={options.orientation as RadioGroupProps['orientation']}
      className="max-w-96"
    />
  )
}

const radioGroup: ComponentEntry = {
  id: 'radio-group',
  name: 'Radio Group',
  category: 'Forms',
  file: 'components/radio-group/radio-group.tsx',
  description: 'Pick exactly one from a short list. The dot springs in, and arrow keys move the pick like native radios.',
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
      id: 'orientation',
      label: 'Layout',
      default: 'vertical',
      choices: [
        { value: 'vertical', label: 'Vertical' },
        { value: 'horizontal', label: 'Horizontal' },
      ],
    },
    {
      id: 'description',
      label: 'Descriptions',
      default: 'yes',
      choices: [
        { value: 'yes', label: 'Show' },
        { value: 'no', label: 'Hide' },
      ],
    },
  ],
  Demo: RadioGroupDemo,
  usage: (values) => {
    const described = values.description === 'yes'
    const list = plans
      .map((p) => `  { value: '${p.value}', label: '${p.label}'${described ? `, description: '${p.description}'` : ''} },`)
      .join('\n')
    const a = attrs({ options: radioGroup.options.filter((o) => o.id !== 'description') }, values)
    return `import { RadioGroup } from '@/components/radio-group/radio-group'

const plans = [
${list}
]

<RadioGroup label="Plan" options={plans} defaultValue="pro"${a} />`
  },
}

export default radioGroup
