// Docs for Badge: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Badge, type BadgeProps } from './badge'

function BadgeDemo({ options }: { options: OptionValues }) {
  const size = options.size as BadgeProps['size']
  const fill = options.fill as BadgeProps['fill']
  return (
    <div className="flex max-w-64 flex-wrap items-center justify-center gap-2">
      <Badge size={size} fill={fill}>Default</Badge>
      <Badge tone="accent" size={size} fill={fill}>Accent</Badge>
      <Badge tone="success" size={size} fill={fill}>Success</Badge>
      <Badge tone="warning" size={size} fill={fill}>Warning</Badge>
      <Badge tone="danger" size={size} fill={fill}>Danger</Badge>
    </div>
  )
}

const badge: ComponentEntry = {
  id: 'badge',
  name: 'Badge',
  category: 'Status',
  file: 'components/badge/badge.tsx',
  description: 'A small pill label for a state or category: filled solid with the real tone color, or gray with text in that color.',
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
      id: 'fill',
      label: 'Fill',
      default: 'solid',
      choices: [
        { value: 'solid', label: 'Solid' },
        { value: 'gray', label: 'Gray' },
      ],
    },
  ],
  Demo: BadgeDemo,
  usage: (values) => {
    const a = attrs(badge, values)
    return `import { Badge } from '@/components/badge/badge'

<Badge${a}>Default</Badge>
<Badge tone="accent"${a}>Accent</Badge>
<Badge tone="success"${a}>Success</Badge>
<Badge tone="warning"${a}>Warning</Badge>
<Badge tone="danger"${a}>Danger</Badge>`
  },
}

export default badge
