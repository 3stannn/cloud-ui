// Docs for Breadcrumbs: the live demo and its entry on the Components page. Not part of what gets copied.
import type { MouseEvent } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Breadcrumbs, type BreadcrumbItem, type BreadcrumbsProps } from './breadcrumbs'

// The demo's links stay on the page.
const stay = (e: MouseEvent<HTMLElement>) => e.preventDefault()

const trail: BreadcrumbItem[] = [
  { label: 'Home', href: '#', onClick: stay },
  { label: 'Projects', href: '#', onClick: stay },
  { label: 'CloudUI', href: '#', onClick: stay },
  { label: 'Components', href: '#', onClick: stay },
  { label: 'Breadcrumbs' },
]

function BreadcrumbsDemo({ options }: { options: OptionValues }) {
  const size = options.size as BreadcrumbsProps['size']
  const maxItems = options.collapse === 'on' ? 3 : undefined
  return (
    <Breadcrumbs
      // A fresh trail when the options change, so a folded one folds again.
      key={`${options.collapse}-${options.variant}-${size}`}
      items={trail}
      variant={options.variant as BreadcrumbsProps['variant']}
      separator={options.separator as BreadcrumbsProps['separator']}
      size={size}
      maxItems={maxItems}
    />
  )
}

const options: ComponentEntry['options'] = [
  {
    id: 'variant',
    label: 'Style',
    default: 'plain',
    choices: [
      { value: 'plain', label: 'Plain' },
      { value: 'ghost', label: 'Ghost' },
      { value: 'soft', label: 'Soft' },
    ],
  },
  {
    id: 'separator',
    label: 'Separator',
    default: 'chevron',
    choices: [
      { value: 'chevron', label: 'Chevron' },
      { value: 'slash', label: 'Slash' },
      { value: 'dot', label: 'Dot' },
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
    id: 'collapse',
    label: 'Collapse',
    default: 'off',
    choices: [
      { value: 'off', label: 'Off' },
      { value: 'on', label: 'On' },
    ],
  },
]

const breadcrumbs: ComponentEntry = {
  id: 'breadcrumbs',
  name: 'Breadcrumbs',
  category: 'Navigation',
  file: 'components/breadcrumbs/breadcrumbs.tsx',
  description: 'Where you are and how you got there. Long trails fold their middle into a "…" that opens the full path again.',
  options,
  Demo: BreadcrumbsDemo,
  usage: (values) => {
    // Collapse isn't a prop: it turns on maxItems.
    const a = attrs({ options: options.filter((o) => o.id !== 'collapse') }, values)
    const max = values.collapse === 'on' ? ' maxItems={3}' : ''
    return `import { Breadcrumbs } from '@/components/breadcrumbs/breadcrumbs'

<Breadcrumbs
  items={[
    { label: 'Home', href: '/' },
    { label: 'Projects', href: '/projects' },
    { label: 'CloudUI', href: '/projects/cloudui' },
    { label: 'Components', href: '/projects/cloudui/components' },
    { label: 'Breadcrumbs' },
  ]}${a ? `\n ${a}` : ''}${max ? `\n ${max}` : ''}
/>`
  },
}

export default breadcrumbs
