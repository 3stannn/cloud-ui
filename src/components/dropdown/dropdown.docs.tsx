// Docs for Dropdown: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { playHover } from '@/sounds/hover/hover'
import { Dropdown, DropdownMenu, type DropdownProps } from './dropdown'

const sortOptions = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'popular', label: 'Most popular' },
  { value: 'name', label: 'Name' },
]

function DropdownDemo({ options }: { options: OptionValues }) {
  return (
    <Dropdown
      options={sortOptions}
      placeholder="Sort by"
      label="Sort by"
      size={options.size as DropdownProps['size']}
      variant={options.variant as DropdownProps['variant']}
      onHighlightChange={() => playHover()}
    />
  )
}

/** The card on the Components page: the menu shown open, playing the hover as the highlight moves. */
function DropdownThumb() {
  const [active, setActive] = useState(0)
  return (
    <DropdownMenu
      options={sortOptions}
      active={active}
      aria-label="Sort by"
      className="static mt-0 w-56"
      onActiveChange={(i) => {
        if (i !== active && i >= 0) playHover()
        if (i >= 0) setActive(i)
      }}
    />
  )
}

const dropdown: ComponentEntry = {
  id: 'dropdown',
  name: 'Dropdown',
  category: 'Forms',
  file: 'components/dropdown/dropdown.tsx',
  description: 'Pick one value from a short list. The menu springs open and works fully from the keyboard.',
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
      id: 'variant',
      label: 'Style',
      default: 'soft',
      choices: [
        { value: 'outline', label: 'Outline' },
        { value: 'soft', label: 'Soft' },
      ],
    },
  ],
  sound: 'hover',
  overlay: 160,
  Demo: DropdownDemo,
  Thumb: DropdownThumb,
  usage: (values) =>
    `import { Dropdown } from '@/components/dropdown/dropdown'
import { playHover } from '@/sounds/hover/hover'

const options = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'popular', label: 'Most popular' },
  { value: 'name', label: 'Name' },
]

<Dropdown
  options={options}
  placeholder="Sort by"
  label="Sort by"${attrs(dropdown, values).replace(/ (?=\w+=)/g, '\n  ')}
  onHighlightChange={() => playHover()}
/>`,
}

export default dropdown
