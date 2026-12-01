// Docs for Copy Button: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { CopyButton, type CopyButtonProps } from './copy-button'

const TEXT = 'npm run add -- copy-button'

function CopyButtonDemo({ options }: { options: OptionValues }) {
  const props = {
    text: TEXT,
    size: options.size as CopyButtonProps['size'],
    variant: options.variant as CopyButtonProps['variant'],
    shape: options.shape as CopyButtonProps['shape'],
  }
  return (
    <div className="flex items-center gap-3">
      <CopyButton aria-label="Copy" {...props} />
      {options.label === 'on' && <CopyButton {...props}>Copy</CopyButton>}
    </div>
  )
}

const copyButton: ComponentEntry = {
  id: 'copy-button',
  name: 'Copy Button',
  category: 'Actions',
  file: 'components/copy-button/copy-button.tsx',
  description: 'Copies text with one press. The copy icon folds into a check with a squish, and the label reads Copied until it settles back.',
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
    {
      id: 'label',
      label: 'Label',
      default: 'on',
      choices: [
        { value: 'on', label: 'On' },
        { value: 'off', label: 'Off' },
      ],
    },
  ],
  sound: 'squish',
  free: true,
  Demo: CopyButtonDemo,
  usage: (values) => {
    const props = attrs({ options: copyButton.options.filter((o) => o.id !== 'label') }, values)
    const icon = `<CopyButton text="${TEXT}" aria-label="Copy"${props} />`
    const labelled = values.label === 'on' ? `\n<CopyButton text="${TEXT}"${props}>Copy</CopyButton>` : ''
    return `import { CopyButton } from '@/components/copy-button/copy-button'\n\n${icon}${labelled}`
  },
}

export default copyButton
