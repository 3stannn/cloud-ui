// Docs for QR Modal: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Button } from '@/components/button/button'
import { QrModal, type QrLevel } from './qr-modal'

const LINK = 'https://cloudui-ten.vercel.app/'

function QrModalDemo({ options }: { options: OptionValues }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Show QR code</Button>
      <QrModal
        open={open}
        onOpenChange={setOpen}
        value={LINK}
        description="Point your phone’s camera at the code."
        level={options.level as QrLevel}
        copyable={options.copyable !== 'no'}
      />
    </>
  )
}

const qrModal: ComponentEntry = {
  id: 'qr-modal',
  name: 'QR Modal',
  category: 'Overlays',
  file: 'components/qr-modal/qr-modal.tsx',
  description: 'A modal with a QR code for a link, drawn in place with no package, and the link underneath with a copy button.',
  options: [
    {
      id: 'level',
      label: 'Error correction',
      default: 'M',
      choices: [
        { value: 'L', label: 'Low' },
        { value: 'M', label: 'Medium' },
        { value: 'Q', label: 'Quartile' },
        { value: 'H', label: 'High' },
      ],
    },
    {
      id: 'copyable',
      label: 'Copy row',
      default: 'yes',
      choices: [
        { value: 'yes', label: 'Shown' },
        { value: 'no', label: 'Hidden' },
      ],
    },
  ],
  Demo: QrModalDemo,
  usage: (values) => {
    const a = (values.level && values.level !== 'M' ? `\n  level="${values.level}"` : '') + (values.copyable === 'no' ? '\n  copyable={false}' : '')
    return `import { useState } from 'react'
import { QrModal } from '@/components/qr-modal/qr-modal'
import { Button } from '@/components/button/button'

const [open, setOpen] = useState(false)

<Button onClick={() => setOpen(true)}>Show QR code</Button>
<QrModal
  open={open}
  onOpenChange={setOpen}
  value="${LINK}"
  description="Point your phone’s camera at the code."${a}
/>`
  },
  sound: 'squish',
}

export default qrModal
