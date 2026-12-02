// Docs for Toast: the live demo and its entry on the Components page. Not part of what gets copied.
import { useRef } from 'react'
import { type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Button } from '@/components/button/button'
import { toast, Toaster, type ToasterProps, type ToastOptions } from './toast'

// Each click shows the next one, so a few clicks build a mixed stack to hover.
const samples: ToastOptions[] = [
  { title: 'brand-kit.zip uploaded', description: 'Saved to Launch week.', tone: 'success' },
  { title: 'Kai joined your bench', description: 'They can comment and copy.' },
  { title: 'Payment declined', description: 'Try another card.', tone: 'danger', action: { label: 'Retry', onClick: () => toast('Retrying payment') } },
  { title: 'Storage almost full', description: 'You have used 92% of your space.', tone: 'warning' },
  { title: 'Draft saved', description: 'Your changes are stored on this device.' },
  { title: 'File deleted', description: 'Q3 report.pdf moved to trash.', action: { label: 'Undo', onClick: () => toast('Restored') } },
]

function ToastDemo({ options }: { options: OptionValues }) {
  const next = useRef(0)
  return (
    <>
      <Button
        onClick={() => {
          toast(samples[next.current % samples.length])
          next.current++
        }}
      >
        Show toast
      </Button>
      <Toaster position={options.position as ToasterProps['position']} />
    </>
  )
}

const toastEntry: ComponentEntry = {
  id: 'toast',
  name: 'Toast',
  category: 'Overlays',
  file: 'components/toast/toast.tsx',
  description: 'Brief notes that stack into a corner and leave on their own. Hover the stack to fan it out and pause the clock. Call toast() from anywhere.',
  options: [
    {
      id: 'position',
      label: 'Position',
      default: 'bottom-right',
      choices: [
        { value: 'bottom-right', label: 'Bottom right' },
        { value: 'bottom-center', label: 'Bottom' },
        { value: 'top-right', label: 'Top right' },
        { value: 'top-center', label: 'Top' },
      ],
    },
  ],
  Demo: ToastDemo,
  usage: (values) => {
    const pos = values.position !== 'bottom-right' ? ` position="${values.position}"` : ''
    return `import { toast, Toaster } from '@/components/toast/toast'

// Once, near the root of your app:
<Toaster${pos} />

// Then from anywhere:
toast('Draft saved')

toast({
  title: 'Payment declined',
  description: 'Try another card.',
  tone: 'danger', // 'default' | 'success' | 'warning' | 'danger'
  action: { label: 'Retry', onClick: retry },
})`
  },
}

export default toastEntry
