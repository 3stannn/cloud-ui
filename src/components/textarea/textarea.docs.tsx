// Docs for Textarea: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Textarea, type TextareaProps } from './textarea'

function TextareaDemo({ options }: { options: OptionValues }) {
  const count = options.count === 'yes'
  return (
    <Textarea
      // Remount so the counter starts fresh when it is switched on.
      key={String(count)}
      aria-label="Feedback"
      placeholder="Tell us what you think. The box grows as you type."
      size={options.size as TextareaProps['size']}
      variant={options.variant as TextareaProps['variant']}
      maxLength={count ? 280 : undefined}
      showCount={count}
    />
  )
}

const textarea: ComponentEntry = {
  id: 'textarea',
  name: 'Textarea',
  category: 'Forms',
  file: 'components/textarea/textarea.tsx',
  description: 'A multi-line text field that grows with what you type, up to a cap, with an optional character count.',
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
      id: 'count',
      label: 'Count',
      default: 'no',
      choices: [
        { value: 'no', label: 'Hide' },
        { value: 'yes', label: 'Show' },
      ],
    },
  ],
  Demo: TextareaDemo,
  usage: (values) => {
    const a = attrs({ options: textarea.options.filter((o) => o.id !== 'count') }, values)
    const count = values.count === 'yes' ? ' maxLength={280} showCount' : ''
    return `import { Textarea } from '@/components/textarea/textarea'

<Textarea aria-label="Feedback" placeholder="Tell us what you think."${a}${count} />`
  },
}

export default textarea
