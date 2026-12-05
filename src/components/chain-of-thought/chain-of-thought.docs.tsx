// Docs for Chain of Thought: the live demo and its entry on the Components page. Not part of what gets copied.
import { useEffect, useRef, useState } from 'react'
import { dotMatrixPatterns, type DotMatrixPattern } from '@/components/dot-matrix-loader/dot-matrix-loader'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { playTick } from '@/sounds/tick/tick'
import { ChainOfThought, ChainOfThoughtStep, type ChainOfThoughtStatus } from './chain-of-thought'

const reasoning = 'The user wants a login page. I will check the layout and the existing form components first, then build the page with them.'

const steps = [
  { label: 'Read app/layout.tsx' },
  { label: 'Read app/globals.css' },
  { label: 'Read components/ui/input.tsx', detail: 'Exports Input and Label' },
  { label: 'Create app/login/page.tsx' },
  { label: 'Run the type check', detail: 'No errors' },
]

/** A step every 1.2s, a pause on the finished chain, then again from the top. */
const TICK = 1200
const REST = 4000

/** Streams the steps in one at a time, like a model working, and loops. */
function useStream(live: boolean) {
  const [tick, setTick] = useState(live ? 0 : steps.length)
  useEffect(() => {
    if (!live) return setTick(steps.length)
    const finished = tick >= steps.length
    const timer = setTimeout(() => setTick(finished ? 0 : tick + 1), finished ? REST : TICK)
    return () => clearTimeout(timer)
  }, [live, tick])
  return tick
}

function Chain({ live, pattern, sound, className }: { live: boolean; pattern: DotMatrixPattern; sound?: boolean; className?: string }) {
  const tick = useStream(live)
  const thinking = tick < steps.length
  const ref = useRef<HTMLDivElement>(null)

  // Each time a step finishes, tick it off, from where that step sits on screen.
  useEffect(() => {
    if (!sound || !live || tick === 0) return
    playTick(undefined, ref.current?.querySelector(`li:nth-child(${tick})`) ?? undefined)
  }, [sound, live, tick])

  return (
    <ChainOfThought ref={ref} thinking={thinking} duration={live ? undefined : 6} reasoning={reasoning} pattern={pattern} className={className}>
      {steps.slice(0, tick + 1).map((step, i) => {
        const status: ChainOfThoughtStatus = i < tick ? 'done' : 'active'
        return <ChainOfThoughtStep key={`${i}`} status={status} label={step.label} detail={status === 'done' ? step.detail : undefined} />
      })}
    </ChainOfThought>
  )
}

function ChainOfThoughtDemo({ options }: { options: OptionValues }) {
  return <Chain key={options.state} live={options.state === 'live'} sound pattern={options.pattern as DotMatrixPattern} className="w-96" />
}

/** The card on the Components page: the chain streaming at full size, cropped by the card's bottom edge. Silent, as it plays on its own. */
function ChainOfThoughtThumb() {
  return (
    <div className="h-32">
      <Chain live pattern="spin" className="w-64" />
    </div>
  )
}

const chainOfThought: ComponentEntry = {
  id: 'chain-of-thought',
  name: 'Chain of Thought',
  category: 'Display',
  file: 'components/chain-of-thought/chain-of-thought.tsx',
  description:
    'An agent thinking out loud: a dot matrix heading while it works, its reasoning, then each step it takes as it streams in, marked running, done or failed.',
  options: [
    {
      id: 'state',
      label: 'State',
      default: 'live',
      choices: [
        { value: 'live', label: 'Streaming' },
        { value: 'done', label: 'Done' },
      ],
    },
    {
      id: 'pattern',
      label: 'Pattern',
      default: 'spin',
      choices: dotMatrixPatterns.map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) })),
    },
  ],
  Demo: ChainOfThoughtDemo,
  Thumb: ChainOfThoughtThumb,
  sound: 'tick',
  usage: (values) => `import { ChainOfThought, ChainOfThoughtStep } from '@/components/chain-of-thought/chain-of-thought'
import { playTick } from '@/sounds/tick/tick'

// Call playTick() when a step turns done.

// status: 'pending' | 'active' | 'done' | 'error'
<ChainOfThought
  thinking={isStreaming}${attrs({ options: chainOfThought.options.filter((o) => o.id === 'pattern') }, values)}
  reasoning="The user wants a login page. I will check the layout first."
>
  <ChainOfThoughtStep status="done" label="Read app/layout.tsx" />
  <ChainOfThoughtStep status="done" label="Read components/ui/input.tsx" detail="Exports Input and Label" />
  <ChainOfThoughtStep status="active" label="Create app/login/page.tsx" />
</ChainOfThought>`,
}

export default chainOfThought
