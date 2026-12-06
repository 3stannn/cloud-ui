// Docs for Receipt Printer: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { cloudIcons } from '@/components/cloud-icon/cloud-icon'
import { RimButton } from '@/components/rim-button/rim-button'
import Logo from '@/docs/brand/Logo'
import type { ComponentEntry } from '@/docs/entries'
import { sources } from '@/docs/source'
import { version } from '../../../package.json'
import { ReceiptPrinter, type ReceiptPrinterProps } from './receipt-printer'

/** The CloudUI mark on a square, like an app icon. */
function Mark() {
  return (
    <span className="flex size-full items-center justify-center bg-cui-primary text-cui-on-primary *:h-auto *:w-2/3">
      <Logo />
    </span>
  )
}

/** How many folders the library has under src/<dir>: one per component, or per sound. */
const folders = (dir: string) => new Set(Object.keys(sources).flatMap((path) => (path.startsWith(`${dir}/`) ? [path.split('/')[1]] : []))).size

/** Today, the way a till prints it: 6 Dec 2026, 14:32. */
const printedAt = () =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date())

/** A receipt for CloudUI itself: everything in the package, at dummy prices. */
function order() {
  return {
    title: 'CloudUI',
    description: `cloudui-react ${version}`,
    total: '$43.17',
    items: [
      { name: 'Components', description: `${folders('components')} for React and Tailwind v4`, amount: '$19.99' },
      { name: 'Sounds', description: `${folders('sounds')} synthesized, no audio files`, amount: '$9.99' },
      { name: 'Cloud Icons', description: `${Object.keys(cloudIcons).length} morphing pairs`, amount: '$9.99' },
    ],
    summary: [
      { label: 'Subtotal', value: '$39.97' },
      { label: 'Tax (8%)', value: '$3.20' },
    ],
    details: [
      { label: 'Package', value: 'cloudui-react' },
      { label: 'Version', value: version },
      { label: 'License', value: 'MIT' },
      { label: 'Date', value: printedAt() },
    ],
    barcode: `CUI-${version}`,
  } satisfies Partial<ReceiptPrinterProps>
}

/** Prints when it comes on screen; Print again remounts it to print a fresh one. */
function ReceiptPrinterDemo({ sound = true }: { sound?: boolean }) {
  const [run, setRun] = useState(0)
  return (
    <ReceiptPrinter
      key={run}
      sound={sound}
      {...order()}
      logo={<Mark />}
      action={
        <RimButton className="rounded-[calc(var(--cui-card-radius)-12px)]" onClick={() => setRun((n) => n + 1)}>
          Print again
        </RimButton>
      }
    />
  )
}

/** The card on the Components page: full size, cropped by the card's bottom edge, so the paper rises into view. Silent, as it prints on its own. */
function ReceiptPrinterThumb() {
  return (
    <div className="h-32">
      <ReceiptPrinterDemo sound={false} />
    </div>
  )
}

/** A list of { label, value } (or item) objects as code, one per line. */
const list = (rows: Record<string, string>[], indent = '    ') =>
  rows.map((row) => `${indent}{ ${Object.entries(row).map(([k, v]) => `${k}: '${v}'`).join(', ')} },`).join('\n')

const receiptPrinter: ComponentEntry = {
  id: 'receipt-printer',
  name: 'Receipt Printer',
  category: 'Display',
  file: 'components/receipt-printer/receipt-printer.tsx',
  description:
    'A printer with the total and the order’s status on its screen. The receipt feeds up out of the slot along its top a few lines at a time, with a whirr for each push, and the status turns to a check once it’s out.',
  options: [],
  sound: 'whirr',
  Demo: () => <ReceiptPrinterDemo />,
  Thumb: ReceiptPrinterThumb,
  usage: () => {
    const o = order()
    return `import { useState } from 'react'
import { ReceiptPrinter } from '@/components/receipt-printer/receipt-printer'
import { RimButton } from '@/components/rim-button/rim-button'

const [run, setRun] = useState(0)

<ReceiptPrinter
  key={run}
  title="${o.title}"
  description="${o.description}"
  total="${o.total}"
  items={[
${list(o.items)}
  ]}
  summary={[
${list(o.summary)}
  ]}
  details={[
${list(o.details)}
  ]}
  barcode="${o.barcode}"
  logo={<img src="/logo.svg" alt="" className="size-full" />}
  action={<RimButton onClick={() => setRun((n) => n + 1)}>Print again</RimButton>}
/>`
  },
}

export default receiptPrinter
