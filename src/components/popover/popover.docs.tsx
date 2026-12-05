// Docs for Popover: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Button } from '@/components/button/button'
import { Popover, type PopoverProps } from './popover'

function PopoverDemo({ options }: { options: OptionValues }) {
  const [open, setOpen] = useState(false)
  const side = options.side as PopoverProps['side']
  return (
    <>
      <Popover
        open={open}
        onOpenChange={setOpen}
        label="Delete file"
        side={side}
        align={options.align as PopoverProps['align']}
        trigger={<Button variant="soft">Delete file</Button>}
      >
        <p className="font-semibold text-cui-fg">Delete this file?</p>
        <p className="mt-1">It moves to the trash for 30 days, then it is gone for good.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button className="bg-cui-danger text-white hover:bg-cui-danger/90" onClick={() => setOpen(false)}>Delete</Button>
        </div>
      </Popover>
    </>
  )
}

const popover: ComponentEntry = {
  id: 'popover',
  name: 'Popover',
  category: 'Overlays',
  file: 'components/popover/popover.tsx',
  description: 'A panel anchored to a button that springs open on click. Closes on a click outside or Escape.',
  options: [
    {
      id: 'side',
      label: 'Side',
      default: 'bottom',
      choices: [
        { value: 'bottom', label: 'Bottom' },
        { value: 'top', label: 'Top' },
      ],
    },
    {
      id: 'align',
      label: 'Align',
      default: 'center',
      choices: [
        { value: 'start', label: 'Start' },
        { value: 'center', label: 'Center' },
        { value: 'end', label: 'End' },
      ],
    },
  ],
  overlay: 176,
  Demo: PopoverDemo,
  usage: (values) => `import { useState } from 'react'
import { Popover } from '@/components/popover/popover'
import { Button } from '@/components/button/button'

const [open, setOpen] = useState(false)

<Popover
  open={open}
  onOpenChange={setOpen}
  label="Delete file"${attrs(popover, values)}
  trigger={<Button variant="soft">Delete file</Button>}
>
  <p className="font-semibold text-cui-fg">Delete this file?</p>
  <p className="mt-1">It moves to the trash for 30 days, then it is gone for good.</p>
  <div className="mt-4 flex justify-end gap-2">
    <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
    <Button className="bg-cui-danger text-white hover:bg-cui-danger/90" onClick={() => setOpen(false)}>Delete</Button>
  </div>
</Popover>`,
}

export default popover
