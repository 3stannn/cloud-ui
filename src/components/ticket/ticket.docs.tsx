// Docs for Ticket: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { Button } from '@/components/button/button'
import type { ComponentEntry, OptionValues } from '@/docs/entries'
import { cn } from '@/lib/cn'
import { playTear } from '@/sounds/tear/tear'
import { Ticket, type TicketProps } from './ticket'

const event = {
  series: 'Night 03',
  venue: 'Live · Online',
  title: 'Soft Launch',
  description: 'Motion, sound and the small details, built live on stage. Bring headphones.',
  details: [
    { label: 'Date', value: '14.11' },
    { label: 'Time', value: '20:00' },
    { label: 'Seat', value: 'B12' },
  ],
  admit: 'One',
  reference: 'CUI-1411-B12',
}

/** A fresh ticket for each layout, so switching it mid-tear starts over whole. */
function TicketDemo({ options }: { options: OptionValues }) {
  const orientation = options.orientation as TicketProps['orientation']
  return <TicketStage key={orientation} orientation={orientation} />
}

/** The ticket, a hint under it, and Put it back, which remounts it whole once it's torn. */
function TicketStage({ orientation }: Pick<TicketProps, 'orientation'>) {
  const [run, setRun] = useState(0)
  const [torn, setTorn] = useState(false)
  return (
    <div className={cn('flex max-w-full flex-col items-center', orientation === 'vertical' ? 'gap-12' : 'gap-8')}>
      <Ticket
        key={run}
        {...event}
        orientation={orientation}
        onTear={() => {
          setTorn(true)
          playTear()
        }}
      />
      <div className="flex items-center gap-4">
        <p className="text-[12px] text-cui-muted">Drag either half to tear it apart.</p>
        <Button
          variant="ghost"
          disabled={!torn}
          onClick={() => {
            setTorn(false)
            setRun((n) => n + 1)
          }}
        >
          Put it back
        </Button>
      </div>
    </div>
  )
}

/** The card on the Components page: the whole ticket, shrunk to fit the card, without the hint and button. */
function TicketThumb() {
  return <Ticket {...event} onTear={() => playTear()} />
}

const ticket: ComponentEntry = {
  id: 'ticket',
  name: 'Ticket',
  category: 'Display',
  file: 'components/ticket/ticket.tsx',
  description:
    'An event ticket with the details up top and a stub with a barcode past a perforation. Drag either half away and it leans open; pull past the threshold and it tears off with a ragged edge, while the other half recoils. Let go early and it springs back.',
  options: [
    {
      id: 'orientation',
      label: 'Layout',
      default: 'horizontal',
      choices: [
        { value: 'horizontal', label: 'Horizontal' },
        { value: 'vertical', label: 'Vertical' },
      ],
    },
  ],
  sound: ['tear'],
  Demo: TicketDemo,
  Thumb: TicketThumb,
  usage: (values) => `import { Ticket } from '@/components/ticket/ticket'
import { playTear } from '@/sounds/tear/tear'

<Ticket${values.orientation === 'vertical' ? '\n  orientation="vertical"' : ''}
  series="${event.series}"
  venue="${event.venue}"
  title="${event.title}"
  description="${event.description}"
  details={[
    { label: 'Date', value: '14.11' },
    { label: 'Time', value: '20:00' },
    { label: 'Seat', value: 'B12' },
  ]}
  admit="${event.admit}"
  reference="${event.reference}"
  onTear={() => playTear()}
/>`,
}

export default ticket
