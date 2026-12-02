// Docs for Kbd: the live demo and its entry on the Components page. Not part of what gets copied.
import { useEffect, useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Kbd, type KbdProps } from './kbd'

// Each key cap and the KeyboardEvent.key values that press it.
const combos = [
  [
    { label: 'Ctrl', keys: ['Control', 'Meta'] },
    { label: 'K', keys: ['k', 'K'] },
  ],
  [
    { label: 'Shift', keys: ['Shift'] },
    { label: 'Enter', keys: ['Enter'] },
  ],
]

/** The keys held down right now, so the caps sink as you press them. */
function useHeldKeys() {
  const [held, setHeld] = useState<Set<string>>(() => new Set())
  useEffect(() => {
    const down = (e: KeyboardEvent) => setHeld((h) => (h.has(e.key) ? h : new Set(h).add(e.key)))
    const up = (e: KeyboardEvent) =>
      setHeld((h) => {
        // Releasing a modifier can swallow the other key's keyup, so let go of everything.
        if (['Control', 'Meta', 'Shift', 'Alt'].includes(e.key)) return new Set()
        const next = new Set(h)
        next.delete(e.key)
        return next
      })
    const clear = () => setHeld(new Set())
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])
  return held
}

function KbdDemo({ options }: { options: OptionValues }) {
  const held = useHeldKeys()
  const size = options.size as KbdProps['size']
  const variant = options.variant as KbdProps['variant']
  return (
    <div className="flex items-center gap-8">
      {combos.map((combo, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {combo.map((k) => (
            <Kbd key={k.label} size={size} variant={variant} pressed={k.keys.some((key) => held.has(key))}>
              {k.label}
            </Kbd>
          ))}
        </span>
      ))}
    </div>
  )
}

const kbd: ComponentEntry = {
  id: 'kbd',
  name: 'Kbd',
  category: 'Display',
  file: 'components/kbd/kbd.tsx',
  description: 'A keyboard key for shortcuts in text and menus. Try pressing Ctrl K: the caps sink as you hold them.',
  options: [
    {
      id: 'variant',
      label: 'Style',
      default: 'raised',
      choices: [
        { value: 'raised', label: 'Raised' },
        { value: 'flat', label: 'Flat' },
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
  ],
  Demo: KbdDemo,
  usage: (values) => {
    const a = attrs(kbd, values)
    return `import { Kbd } from '@/components/kbd/kbd'

<Kbd${a}>Ctrl</Kbd>
<Kbd${a}>K</Kbd>`
  },
}

export default kbd
