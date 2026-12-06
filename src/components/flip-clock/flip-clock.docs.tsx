// Docs for Flip Clock: the live demo and its entry on the Components page. Not part of what gets copied.
import type { ComponentEntry, OptionValues } from '@/docs/entries'
import { playFlap } from '@/sounds/flap/flap'
import { FlipClock, type FlipClockProps } from './flip-clock'

/** The picked options as props. */
function props(options: OptionValues) {
  return {
    layout: options.layout as FlipClockProps['layout'],
    fill: options.fill as FlipClockProps['fill'],
    size: options.size as FlipClockProps['size'],
    seconds: options.seconds === 'on',
    hour12: options.format === '12h',
  }
}

function FlipClockDemo({ options }: { options: OptionValues }) {
  return <FlipClock {...props(options)} onFlip={(card) => playFlap(undefined, card)} />
}

/** The grid card: the same clock, silent, so the Components page doesn't clack every second. */
function FlipClockThumb() {
  return <FlipClock seconds />
}

const flipClock: ComponentEntry = {
  id: 'flip-clock',
  name: 'Flip Clock',
  category: 'Display',
  file: 'components/flip-clock/flip-clock.tsx',
  description: 'A split-flap clock. Every digit sits on its own card, and when it changes the top half folds down over the hinge to show the next.',
  options: [
    {
      id: 'layout',
      label: 'Cards',
      default: 'digits',
      choices: [
        { value: 'digits', label: 'Digits' },
        { value: 'pairs', label: 'Pairs' },
      ],
    },
    {
      id: 'fill',
      label: 'Fill',
      default: 'solid',
      choices: [
        { value: 'solid', label: 'Solid' },
        { value: 'soft', label: 'Soft' },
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
    {
      id: 'seconds',
      label: 'Seconds',
      default: 'on',
      choices: [
        { value: 'off', label: 'Off' },
        { value: 'on', label: 'On' },
      ],
    },
    {
      id: 'format',
      label: 'Format',
      default: '12h',
      choices: [
        { value: '12h', label: '12h' },
        { value: '24h', label: '24h' },
      ],
    },
  ],
  sound: 'flap',
  Demo: FlipClockDemo,
  Thumb: FlipClockThumb,
  usage: (values) => {
    const p = props(values)
    const extra = [
      p.layout !== 'digits' && ` layout="${p.layout}"`,
      p.fill !== 'solid' && ` fill="${p.fill}"`,
      p.size !== 'md' && ` size="${p.size}"`,
      p.seconds && ' seconds',
      !p.hour12 && ' hour12={false}',
    ]
      .filter(Boolean)
      .join('')
    return `import { FlipClock } from '@/components/flip-clock/flip-clock'
import { playFlap } from '@/sounds/flap/flap'

<FlipClock${extra} onFlip={(card) => playFlap(undefined, card)} />`
  },
  examples: [
    {
      id: 'time-zone',
      title: 'Another time zone',
      description: 'Pass an IANA time zone to show the time somewhere else.',
      Demo: () => <FlipClock timeZone="Asia/Tokyo" layout="pairs" size="sm" onFlip={(card) => playFlap(undefined, card)} />,
      code: `import { FlipClock } from '@/components/flip-clock/flip-clock'
import { playFlap } from '@/sounds/flap/flap'

<FlipClock timeZone="Asia/Tokyo" layout="pairs" size="sm" onFlip={(card) => playFlap(undefined, card)} />`,
    },
  ],
}

export default flipClock
