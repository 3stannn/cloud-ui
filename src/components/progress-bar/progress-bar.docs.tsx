// Docs for Progress Bar: the live demo and its entry on the Components page. Not part of what gets copied.
import { useEffect, useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { ProgressBar, type ProgressBarProps } from './progress-bar'

/** Climbs in uneven steps, then starts over, so the glide shows. */
function useFakeUpload() {
  const [value, setValue] = useState(12)
  useEffect(() => {
    const id = window.setInterval(() => setValue((v) => (v >= 100 ? 0 : Math.min(100, v + 8 + Math.round(Math.random() * 18)))), 900)
    return () => window.clearInterval(id)
  }, [])
  return value
}

function ProgressBarDemo({ options }: { options: OptionValues }) {
  const value = useFakeUpload()
  const indeterminate = options.state === 'indeterminate'
  return (
    <ProgressBar
      label={indeterminate ? 'Preparing files' : 'Uploading'}
      value={indeterminate ? undefined : value}
      showValue={!indeterminate}
      size={options.size as ProgressBarProps['size']}
    />
  )
}

const progressBar: ComponentEntry = {
  id: 'progress-bar',
  name: 'Progress Bar',
  category: 'Status',
  file: 'components/progress-bar/progress-bar.tsx',
  description: 'How far a task has come. The fill glides to each new value; with no value it sweeps until the end is known.',
  options: [
    {
      id: 'state',
      label: 'Progress',
      default: 'determinate',
      choices: [
        { value: 'determinate', label: 'Known' },
        { value: 'indeterminate', label: 'Unknown' },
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
  Demo: ProgressBarDemo,
  usage: (values) => {
    const a = attrs({ options: progressBar.options.filter((o) => o.id === 'size') }, values)
    const tag =
      values.state === 'indeterminate'
        ? `<ProgressBar label="Preparing files"${a} />`
        : `<ProgressBar label="Uploading" value={progress} showValue${a} />`
    return `import { ProgressBar } from '@/components/progress-bar/progress-bar'

${tag}`
  },
}

export default progressBar
