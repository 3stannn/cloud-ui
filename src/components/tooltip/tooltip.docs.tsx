// Docs for Tooltip: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Button } from '@/components/button/button'
import { Tooltip, type TooltipProps } from './tooltip'

function TooltipDemo({ options }: { options: OptionValues }) {
  return (
    <div className="flex gap-2">
      {['Save', 'Share', 'Delete'].map((label) => (
        <Tooltip
          key={label}
          content={`${label} this file`}
          placement={options.placement as TooltipProps['placement']}
          variant={options.variant as TooltipProps['variant']}
        >
          <Button variant="soft">{label}</Button>
        </Tooltip>
      ))}
    </div>
  )
}

const tooltip: ComponentEntry = {
  id: 'tooltip',
  name: 'Tooltip',
  category: 'Overlays',
  file: 'components/tooltip/tooltip.tsx',
  description: 'A short label on hover or keyboard focus. It waits a beat, then shows at once as you move between triggers.',
  options: [
    {
      id: 'placement',
      label: 'Placement',
      default: 'top',
      choices: [
        { value: 'top', label: 'Top' },
        { value: 'bottom', label: 'Bottom' },
        { value: 'left', label: 'Left' },
        { value: 'right', label: 'Right' },
      ],
    },
    {
      id: 'variant',
      label: 'Style',
      default: 'solid',
      choices: [
        { value: 'solid', label: 'Solid' },
        { value: 'raised', label: 'Raised' },
      ],
    },
  ],
  overlay: 32,
  Demo: TooltipDemo,
  usage: (values) => `import { Tooltip } from '@/components/tooltip/tooltip'

<Tooltip content="Save this file"${attrs(tooltip, values)}>
  <Button variant="soft">Save</Button>
</Tooltip>`,
}

export default tooltip
