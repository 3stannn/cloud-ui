// Docs for Floating TOC: the live demo and its entry on the Components page. Not part of what gets copied.
import { useId, useRef } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { cn } from '@/lib/cn'
import { FloatingToc, type FloatingTocProps } from './floating-toc'

const sections = [
  { id: 'overview', label: 'Overview', text: 'CloudUI is a set of monochrome React components with small synthesized sounds. Copy the ones you need, or install the package and import them.' },
  { id: 'installation', label: 'Installation', text: 'Install the package with npm, then import the styles once, right after Tailwind. Components take your app’s font and leave the rest of the page alone.' },
  { id: 'quick-start', label: 'Quick start', text: 'Wrap your app in ThemeProvider to switch themes, then drop in a component. Every one works uncontrolled, so a Button or a Tabs needs no state to start.' },
  { id: 'configuration', label: 'Configuration', text: 'Themes and sounds are set once, at the top, and every component follows.' },
  { id: 'themes', label: 'Themes', level: 2 as const, text: 'Light, dark, paper and ember ship in the box. A theme is a block of CSS variables, so adding one is copying a block and changing the values.' },
  { id: 'sounds', label: 'Sounds', level: 2 as const, text: 'Sounds are made with the Web Audio API, so there are no files to load. Turn them off or down for the whole app with useSound.' },
  { id: 'api-reference', label: 'API reference', text: 'Each component page lists its props, with the defaults and what every option changes. Types ship with the package.' },
  { id: 'troubleshooting', label: 'Troubleshooting', text: 'If a component looks unstyled, check that the styles are imported after Tailwind and that your Tailwind build can see the package.' },
]

function FloatingTocDemo({ options, compact = false }: { options: OptionValues; compact?: boolean }) {
  const scroller = useRef<HTMLDivElement>(null)
  // Prefixed ids, so two demos on one page never point at each other's headings.
  const prefix = useId().replace(/[^a-zA-Z0-9]/g, '')
  const side = options.side as FloatingTocProps['side']
  const items = sections.map((s) => ({ id: `${prefix}-${s.id}`, label: s.label, level: s.level }))

  return (
    <div className={cn('flex items-center gap-8', side === 'left' && 'flex-row-reverse')}>
      <div ref={scroller} className={cn('scroll-fade overflow-y-auto pr-2', compact ? 'h-48 w-64' : 'h-80 w-96')}>
        {sections.map((s, i) => (
          <section key={s.id} className={cn(i > 0 && 'mt-8', i === sections.length - 1 && 'pb-48')}>
            <h3 id={`${prefix}-${s.id}`} className={cn('font-semibold text-cui-fg', s.level === 2 ? 'text-[14px]' : 'text-[16px]')}>
              {s.label}
            </h3>
            <p className="mt-2 text-[14px] leading-6 text-cui-fg-2">{s.text}</p>
          </section>
        ))}
      </div>
      <FloatingToc items={items} scrollContainer={scroller} offset={16} side={side} trigger={options.trigger as FloatingTocProps['trigger']} />
    </div>
  )
}

// The tile is too small for the full article, so it gets a shorter, narrower one at near full size.
function FloatingTocThumb() {
  return <FloatingTocDemo compact options={{ trigger: 'hover', side: 'right' }} />
}

const floatingToc: ComponentEntry = {
  id: 'floating-toc',
  name: 'Floating TOC',
  category: 'Navigation',
  file: 'components/floating-toc/floating-toc.tsx',
  description: 'A slim column of bars that follows the scroll. Hover it and the headings spring out beside it; pick one to glide there.',
  options: [
    {
      id: 'trigger',
      label: 'Trigger',
      default: 'hover',
      choices: [
        { value: 'hover', label: 'Hover' },
        { value: 'press', label: 'Press' },
      ],
    },
    {
      id: 'side',
      label: 'Side',
      default: 'right',
      choices: [
        { value: 'right', label: 'Right' },
        { value: 'left', label: 'Left' },
      ],
    },
  ],
  Demo: FloatingTocDemo,
  Thumb: FloatingTocThumb,
  usage: (values) => `import { FloatingToc } from '@/components/floating-toc/floating-toc'

const items = [
${sections.map((s) => `  { id: '${s.id}', label: '${s.label}'${s.level ? `, level: ${s.level}` : ''} },`).join('\n')}
]

// Each id matches a heading on the page, e.g. <h2 id="overview">Overview</h2>
<FloatingToc
  items={items}${attrs(floatingToc, values)}
  className="fixed ${values.side === 'left' ? 'left-6' : 'right-6'} top-1/2 -translate-y-1/2"
/>`,
}

export default floatingToc
