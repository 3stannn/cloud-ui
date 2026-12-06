// Docs for Popover: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Button } from '@/components/button/button'
import { Popover, type PopoverProps } from './popover'

/** A deep red button that only fires after being held: a darker fill sweeps across, and letting go early drains it back. */
function HoldToDelete({ onDelete }: { onDelete: () => void }) {
  const [holding, setHolding] = useState(false)
  const start = () => setHolding(true)
  const stop = () => setHolding(false)
  return (
    <Button
      className="relative overflow-hidden bg-red-600 text-white hover:bg-red-700"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault()
          start()
        }
      }}
      onKeyUp={stop}
      onBlur={stop}
    >
      <span
        aria-hidden="true"
        onTransitionEnd={() => holding && (setHolding(false), onDelete())}
        className={
          'absolute inset-0 origin-left bg-black/25 transition-[scale] ' +
          (holding ? 'scale-x-100 duration-1000 ease-linear' : 'scale-x-0 duration-300 ease-cui-glide')
        }
      />
      <span className="relative">Hold to delete</span>
    </Button>
  )
}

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
          <HoldToDelete onDelete={() => setOpen(false)} />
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

// Fires only after a 1s hold; letting go early drains the fill back.
function HoldToDelete({ onDelete }: { onDelete: () => void }) {
  const [holding, setHolding] = useState(false)
  return (
    <Button
      className="relative overflow-hidden bg-red-600 text-white hover:bg-red-700"
      onPointerDown={() => setHolding(true)}
      onPointerUp={() => setHolding(false)}
      onPointerLeave={() => setHolding(false)}
    >
      <span
        aria-hidden="true"
        onTransitionEnd={() => holding && (setHolding(false), onDelete())}
        className={'absolute inset-0 origin-left bg-black/25 transition-[scale] ' +
          (holding ? 'scale-x-100 duration-1000 ease-linear' : 'scale-x-0 duration-300')}
      />
      <span className="relative">Hold to delete</span>
    </Button>
  )
}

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
    <HoldToDelete onDelete={() => setOpen(false)} />
  </div>
</Popover>`,
}

export default popover
