// Docs for Ticket: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { Button } from '@/components/button/button'
import Logo from '@/docs/brand/Logo'
import type { ComponentEntry, OptionValues } from '@/docs/entries'
import { cn } from '@/lib/cn'
import { playClick } from '@/sounds/click/click'
import { playTear } from '@/sounds/tear/tear'
import { Ticket, type TicketProps } from './ticket'

const cloudui = {
  name: 'Pro license',
  price: '$19.99',
  note: 'One-time payment, free updates for life',
  features: ['50+ components, every one on npm', 'Sounds synthesized in code, no files', 'Light and dark themes, scoped styles'],
  action: 'Install CloudUI',
}

function Wordmark() {
  return (
    <span className="flex items-center gap-2 text-[16px] leading-6 font-bold">
      <Logo size={32} />
      CloudUI
    </span>
  )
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
        {...cloudui}
        orientation={orientation}
        logo={<Wordmark />}
        onAction={() => playClick()}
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

/** The card on the Components page: vertical, full size, cropped by the card's bottom edge. */
function TicketThumb() {
  return (
    <div className="h-32">
      <Ticket {...cloudui} orientation="vertical" logo={<Wordmark />} onAction={() => playClick()} onTear={() => playTear()} />
    </div>
  )
}

const ticket: ComponentEntry = {
  id: 'ticket',
  name: 'Ticket',
  category: 'Display',
  file: 'components/ticket/ticket.tsx',
  description:
    'A ticket in two halves joined by a perforation. Drag either half away and it leans open; pull past the threshold and it tears off with a ragged edge, while the other half recoils. Let go early and it springs back.',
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
  sound: ['tear', 'click'],
  Demo: TicketDemo,
  Thumb: TicketThumb,
  usage: (values) => `import { Ticket } from '@/components/ticket/ticket'
import { playClick } from '@/sounds/click/click'
import { playTear } from '@/sounds/tear/tear'

<Ticket${values.orientation === 'vertical' ? '\n  orientation="vertical"' : ''}
  logo={<img src="/logo.svg" alt="" className="h-8" />}
  name="${cloudui.name}"
  price="${cloudui.price}"
  note="${cloudui.note}"
  features={['50+ components, every one on npm', 'Sounds synthesized in code, no files', 'Light and dark themes, scoped styles']}
  action="Install CloudUI"
  onAction={() => playClick()}
  onTear={() => playTear()}
/>`,
}

export default ticket
