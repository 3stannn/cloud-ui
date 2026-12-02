// Docs for Tabs: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Tabs, type TabsProps } from './tabs'

const items = [
  { value: 'overview', label: 'Overview', content: 'A quick look at traffic, errors and spend for the last 7 days.' },
  { value: 'deployments', label: 'Deployments', content: '12 deployments this week. The latest went live 4 minutes ago.' },
  { value: 'logs', label: 'Logs', content: 'Live output from every function, kept for 3 days.' },
  { value: 'settings', label: 'Settings', content: 'Domains, environment variables and team access.' },
]

function TabsDemo({ options }: { options: OptionValues }) {
  return (
    <Tabs
      label="Project"
      items={items}
      variant={options.variant as TabsProps['variant']}
      size={options.size as TabsProps['size']}
      className="w-80"
      panelClassName="min-h-12"
    />
  )
}

const tabs: ComponentEntry = {
  id: 'tabs',
  name: 'Tabs',
  category: 'Navigation',
  file: 'components/tabs/tabs.tsx',
  description: 'Switch between views in one place. An underline or pill glides to the picked tab and the panel fades up.',
  options: [
    {
      id: 'variant',
      label: 'Style',
      default: 'underline',
      choices: [
        { value: 'underline', label: 'Underline' },
        { value: 'soft', label: 'Soft' },
        { value: 'ghost', label: 'Ghost' },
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
  Demo: TabsDemo,
  usage: (values) => `import { Tabs } from '@/components/tabs/tabs'

const items = [
${items.map((t) => `  { value: '${t.value}', label: '${t.label}', content: '${t.content}' },`).join('\n')}
]

<Tabs label="Project" items={items}${attrs(tabs, values)} />`,
}

export default tabs
