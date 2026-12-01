// Docs for StatusDot: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { StatusDot, type StatusDotProps } from './status-dot'

/** All four pulse, and since they mount together their rings burst out in step. */
function Dots({ size }: { size?: StatusDotProps['size'] }) {
  return (
    <>
      <StatusDot tone="success" size={size} pulse>Operational</StatusDot>
      <StatusDot tone="warning" size={size} pulse>Deploying</StatusDot>
      <StatusDot tone="danger" size={size} pulse>Down</StatusDot>
      <StatusDot size={size} pulse>Paused</StatusDot>
    </>
  )
}

function StatusDotDemo({ options }: { options: OptionValues }) {
  return (
    // Two by two on narrow screens, one row once there's room for it.
    <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:items-center sm:gap-x-6">
      <Dots size={options.size as StatusDotProps['size']} />
    </div>
  )
}

/** The card is too narrow for one row, so it always shows two by two. */
function StatusDotThumb() {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-3">
      <Dots />
    </div>
  )
}

const statusDot: ComponentEntry = {
  id: 'status-dot',
  name: 'Status Dot',
  category: 'Status',
  file: 'components/status-dot/status-dot.tsx',
  description: 'A colored dot with a label for the state of a service or job. It can pulse while something is in progress.',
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
  ],
  Demo: StatusDotDemo,
  Thumb: StatusDotThumb,
  usage: (values) => {
    const a = attrs(statusDot, values)
    return `import { StatusDot } from '@/components/status-dot/status-dot'

<StatusDot tone="success"${a} pulse>Operational</StatusDot>
<StatusDot tone="warning"${a} pulse>Deploying</StatusDot>
<StatusDot tone="danger"${a} pulse>Down</StatusDot>
<StatusDot${a} pulse>Paused</StatusDot>`
  },
}

export default statusDot
