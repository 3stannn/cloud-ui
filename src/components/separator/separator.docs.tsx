// Docs for Separator: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Separator, type SeparatorProps } from './separator'

function SeparatorDemo({ options }: { options: OptionValues }) {
  const orientation = options.orientation as SeparatorProps['orientation']
  const variant = options.variant as SeparatorProps['variant']
  const label = options.label === 'text' ? 'or' : undefined

  if (orientation === 'vertical') {
    return (
      <div className="flex h-16 items-center gap-4 text-[14px] text-cui-fg">
        <span>Blog</span>
        <Separator orientation="vertical" variant={variant}>{label}</Separator>
        <span>Docs</span>
        <Separator orientation="vertical" variant={variant}>{label}</Separator>
        <span>Source</span>
      </div>
    )
  }

  return (
    <div className="flex w-64 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <span className="text-[14px] font-semibold text-cui-fg">CloudUI</span>
        <span className="text-[14px] text-cui-muted">Synthesized UI sounds for React.</span>
      </div>
      <Separator variant={variant}>{label}</Separator>
      <span className="text-[14px] text-cui-muted">Built on the Web Audio API.</span>
    </div>
  )
}

const separator: ComponentEntry = {
  id: 'separator',
  name: 'Separator',
  category: 'Layout',
  file: 'components/separator/separator.tsx',
  description: 'A hairline between groups of content, across or down. Solid, dashed or dotted, with an optional label in the middle.',
  options: [
    {
      id: 'orientation',
      label: 'Orientation',
      default: 'horizontal',
      choices: [
        { value: 'horizontal', label: 'Horizontal' },
        { value: 'vertical', label: 'Vertical' },
      ],
    },
    {
      id: 'variant',
      label: 'Style',
      default: 'solid',
      choices: [
        { value: 'solid', label: 'Solid' },
        { value: 'dashed', label: 'Dashed' },
        { value: 'dotted', label: 'Dotted' },
      ],
    },
    {
      id: 'label',
      label: 'Label',
      default: 'none',
      choices: [
        { value: 'none', label: 'None' },
        { value: 'text', label: 'Text' },
      ],
    },
  ],
  Demo: SeparatorDemo,
  usage: (values) => {
    // The label is children, not a prop, so it stays out of the attributes.
    const a = attrs({ options: separator.options.filter((o) => o.id !== 'label') }, values)
    const tag = values.label === 'text' ? `<Separator${a}>or</Separator>` : `<Separator${a} />`
    return `import { Separator } from '@/components/separator/separator'

${tag}`
  },
}

export default separator
