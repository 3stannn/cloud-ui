// Docs for Modal: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Button } from '@/components/button/button'
import { Modal, type ModalProps } from './modal'

function ModalDemo({ options }: { options: OptionValues }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open modal</Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Publish changes?"
        description="Everyone with access will see the new version."
        size={options.size as ModalProps['size']}
        dismissable={options.dismissable !== 'no'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Publish</Button>
          </>
        }
      >
        Your edits since this morning go live at once. You can roll back from the history at any time.
      </Modal>
    </>
  )
}

const modal: ComponentEntry = {
  id: 'modal',
  name: 'Modal',
  category: 'Overlays',
  file: 'components/modal/modal.tsx',
  description: 'A dialog over a dimmed page. The panel springs up, keeps focus inside, and closes on Escape or a click outside.',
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
    {
      id: 'dismissable',
      label: 'Click outside',
      default: 'yes',
      choices: [
        { value: 'yes', label: 'Closes' },
        { value: 'no', label: 'Stays' },
      ],
    },
  ],
  Demo: ModalDemo,
  usage: (values) => {
    const a = attrs({ options: modal.options.filter((o) => o.id === 'size') }, values) + (values.dismissable === 'no' ? ' dismissable={false}' : '')
    return `import { useState } from 'react'
import { Modal } from '@/components/modal/modal'
import { Button } from '@/components/button/button'

const [open, setOpen] = useState(false)

<Button onClick={() => setOpen(true)}>Open modal</Button>
<Modal
  open={open}
  onOpenChange={setOpen}
  title="Publish changes?"
  description="Everyone with access will see the new version."${a}
  footer={
    <>
      <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      <Button onClick={() => setOpen(false)}>Publish</Button>
    </>
  }
>
  Your edits since this morning go live at once. You can roll back from the history at any time.
</Modal>`
  },
}

export default modal
