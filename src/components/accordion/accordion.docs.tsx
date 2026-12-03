// Docs for Accordion: the live demo and its entry on the Components page. Not part of what gets copied.
import { type ComponentEntry, type OptionValues } from '@/docs/entries'
import { cn } from '@/lib/cn'
import { Accordion, AccordionItem, type AccordionIcon, type AccordionProps } from './accordion'

const faq = [
  {
    value: 'what',
    title: 'What is CloudUI?',
    body: 'React components and synthesized sounds, styled with Tailwind CSS.',
  },
  {
    value: 'files',
    title: 'Do the sounds need audio files?',
    body: 'No. Every sound is made in the browser with the Web Audio API, so there is nothing to load.',
  },
  {
    value: 'mute',
    title: 'Can I turn the sounds off?',
    body: 'Yes. One switch mutes them all, and the setting is remembered.',
  },
]

/** A plus that turns into an x when its item opens. */
const plusIcon =
  (size: number): AccordionIcon =>
  (open) => (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      className={cn('transition-[rotate] duration-300 ease-cui-spring', open && 'rotate-45')}
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  )

function AccordionDemo({ options }: { options: OptionValues }) {
  const multiple = options.type === 'multiple'
  return (
    <Accordion
      // Remount when switching modes so the open items reset cleanly.
      key={options.type}
      multiple={multiple}
      defaultValue={multiple ? ['what', 'files'] : ['what']}
      size={options.size as AccordionProps['size']}
      variant={options.variant as AccordionProps['variant']}
      disabled={options.disabled === 'all'}
      icon={options.icon === 'plus' ? plusIcon(options.size === 'sm' ? 12 : 16) : undefined}
      className="w-80"
    >
      {faq.map((item) => (
        <AccordionItem
          key={item.value}
          value={item.value}
          title={item.title}
          disabled={options.disabled === 'item' && item.value === 'mute'}
        >
          {item.body}
        </AccordionItem>
      ))}
    </Accordion>
  )
}

/** The card on the Components page: a compact list that still opens and closes. */
function AccordionThumb() {
  return (
    <Accordion size="sm" variant="card" defaultValue={['what']} className="w-64">
      {faq.map((item) => (
        <AccordionItem key={item.value} value={item.value} title={item.title}>
          {item.body}
        </AccordionItem>
      ))}
    </Accordion>
  )
}

function usage(values: OptionValues) {
  const multiple = values.type === 'multiple'
  const plus = values.icon === 'plus'
  const iconSize = values.size === 'sm' ? 12 : 16
  const props = [
    multiple && ' multiple',
    values.variant !== 'line' && ` variant="${values.variant}"`,
    values.size !== 'md' && ` size="${values.size}"`,
    values.disabled === 'all' && ' disabled',
    plus && ' icon={plus}',
    ` defaultValue={${multiple ? "['what', 'files']" : "['what']"}}`,
  ]
    .filter(Boolean)
    .join('')

  const items = faq
    .map((i) => {
      const off = values.disabled === 'item' && i.value === 'mute' ? ' disabled' : ''
      return `  <AccordionItem value="${i.value}" title="${i.title}"${off}>\n    ${i.body}\n  </AccordionItem>`
    })
    .join('\n')

  const plusCode = plus
    ? `

// Gets the open state, so it draws its own open look: a plus that turns into an x.
const plus = (open: boolean) => (
  <svg viewBox="0 0 24 24" width={${iconSize}} height={${iconSize}} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"
    className={open ? 'rotate-45 transition-[rotate] duration-300 ease-cui-spring' : 'transition-[rotate] duration-300 ease-cui-spring'}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)`
    : ''

  return `import { Accordion, AccordionItem } from '@/components/accordion/accordion'${plusCode}

<Accordion${props}>
${items}
</Accordion>`
}

const accordion: ComponentEntry = {
  id: 'accordion',
  name: 'Accordion',
  category: 'Controls',
  file: 'components/accordion/accordion.tsx',
  description: 'Headings that show or hide their content. Panels slide to their natural height and the chevron turns with a spring.',
  options: [
    {
      id: 'variant',
      label: 'Style',
      default: 'line',
      choices: [
        { value: 'line', label: 'Lines' },
        { value: 'plain', label: 'Plain' },
        { value: 'card', label: 'Cards' },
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
      id: 'type',
      label: 'Open',
      default: 'single',
      choices: [
        { value: 'single', label: 'One' },
        { value: 'multiple', label: 'Many' },
      ],
    },
    {
      id: 'icon',
      label: 'Icon',
      default: 'chevron',
      choices: [
        { value: 'chevron', label: 'Chevron' },
        { value: 'plus', label: 'Plus' },
      ],
    },
    {
      id: 'disabled',
      label: 'Disabled',
      default: 'none',
      choices: [
        { value: 'none', label: 'None' },
        { value: 'item', label: 'One item' },
        { value: 'all', label: 'All' },
      ],
    },
  ],
  Demo: AccordionDemo,
  Thumb: AccordionThumb,
  usage,
}

export default accordion
