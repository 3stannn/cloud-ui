// Docs for Spinner: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Button } from '@/components/button/button'
import { Spinner, type SpinnerProps } from './spinner'

function SpinnerDemo({ options }: { options: OptionValues }) {
  const variant = options.variant as SpinnerProps['variant']
  return (
    <div className="flex items-center gap-8">
      <Spinner variant={variant} size={options.size as SpinnerProps['size']} />
      <Button disabled>
        <Spinner variant={variant} size="sm" className="text-current" label="Saving" />
        Saving
      </Button>
    </div>
  )
}

const spinner: ComponentEntry = {
  id: 'spinner',
  name: 'Spinner',
  category: 'Status',
  file: 'components/spinner/spinner.tsx',
  description: 'Something is loading. A ring, dots or bars, drawn in the text color so it works inside a Button too.',
  options: [
    {
      id: 'variant',
      label: 'Style',
      default: 'ring',
      choices: [
        { value: 'ring', label: 'Ring' },
        { value: 'dots', label: 'Dots' },
        { value: 'bars', label: 'Bars' },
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
  ],
  Demo: SpinnerDemo,
  usage: (values) => `import { Spinner } from '@/components/spinner/spinner'

<Spinner${attrs(spinner, values)} />`,
}

export default spinner
