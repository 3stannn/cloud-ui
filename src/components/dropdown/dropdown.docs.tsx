// Docs for Dropdown: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { playHover } from '@/sounds/hover/hover'
import { Dropdown, DropdownMenu, type DropdownOption, type DropdownProps } from './dropdown'

interface Variation {
  /** Example heading and line on the page. */
  title: string
  description: string
  label: string
  placeholder: string
  options: DropdownOption[]
  /** The options array as it reads in the usage snippet. */
  code: string
}

const variations: Record<string, Variation> = {
  plain: {
    title: 'Default',
    description: 'A plain list of labels.',
    label: 'Sort by',
    placeholder: 'Sort by',
    options: [
      { value: 'newest', label: 'Newest' },
      { value: 'oldest', label: 'Oldest' },
      { value: 'popular', label: 'Most popular' },
      { value: 'name', label: 'Name' },
    ],
    code: `[
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'popular', label: 'Most popular' },
  { value: 'name', label: 'Name' },
]`,
  },
  shortcuts: {
    title: 'With shortcuts',
    description: 'A keyboard shortcut at the end of each row.',
    label: 'View as',
    placeholder: 'View as',
    options: [
      { value: 'list', label: 'List', shortcut: '⌘1' },
      { value: 'grid', label: 'Grid', shortcut: '⌘2' },
      { value: 'board', label: 'Board', shortcut: '⌘3' },
    ],
    code: `[
  { value: 'list', label: 'List', shortcut: '⌘1' },
  { value: 'grid', label: 'Grid', shortcut: '⌘2' },
  { value: 'board', label: 'Board', shortcut: '⌘3' },
]`,
  },
  descriptions: {
    title: 'With descriptions',
    description: 'A quieter second line under each label.',
    label: 'Visibility',
    placeholder: 'Visibility',
    options: [
      { value: 'public', label: 'Public', description: 'Anyone with the link' },
      { value: 'team', label: 'Team', description: 'Only people in your team' },
      { value: 'private', label: 'Private', description: 'Only you' },
    ],
    code: `[
  { value: 'public', label: 'Public', description: 'Anyone with the link' },
  { value: 'team', label: 'Team', description: 'Only people in your team' },
  { value: 'private', label: 'Private', description: 'Only you' },
]`,
  },
  sections: {
    title: 'With sections',
    description: 'Rows grouped under headings, with a destructive row in its own group.',
    label: 'Move to',
    placeholder: 'Move to',
    options: [
      { value: 'inbox', label: 'Inbox', section: 'Folders' },
      { value: 'drafts', label: 'Drafts', section: 'Folders' },
      { value: 'archive', label: 'Archive', section: 'Folders' },
      { value: 'trash', label: 'Trash', section: 'Danger zone', description: 'Deleted after 30 days', danger: true },
    ],
    code: `[
  { value: 'inbox', label: 'Inbox', section: 'Folders' },
  { value: 'drafts', label: 'Drafts', section: 'Folders' },
  { value: 'archive', label: 'Archive', section: 'Folders' },
  { value: 'trash', label: 'Trash', section: 'Danger zone', description: 'Deleted after 30 days', danger: true },
]`,
  },
  disabled: {
    title: 'With disabled items',
    description: 'Rows that show but cannot be picked.',
    label: 'Plan',
    placeholder: 'Plan',
    options: [
      { value: 'free', label: 'Free', description: '$0 per month' },
      { value: 'pro', label: 'Pro', description: '$12 per month' },
      { value: 'enterprise', label: 'Enterprise', description: 'Contact sales', disabled: true },
    ],
    code: `[
  { value: 'free', label: 'Free', description: '$0 per month' },
  { value: 'pro', label: 'Pro', description: '$12 per month' },
  { value: 'enterprise', label: 'Enterprise', description: 'Contact sales', disabled: true },
]`,
  },
}

/** The usage snippet for one set of rows, with any size or style props. */
function snippet(v: Variation, props = '') {
  return `import { Dropdown } from '@/components/dropdown/dropdown'
import { playHover } from '@/sounds/hover/hover'

const options = ${v.code}

<Dropdown
  options={options}
  placeholder="${v.placeholder}"
  label="${v.label}"${props.replace(/ (?=\w+=)/g, '\n  ')}
  onHighlightChange={() => playHover()}
/>`
}

function DropdownDemo({ options }: { options: OptionValues }) {
  const v = variations.plain
  return (
    <Dropdown
      options={v.options}
      placeholder={v.placeholder}
      label={v.label}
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
      options={variations.plain.options}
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
  description: 'Pick one value from a short list. Rows can carry descriptions, shortcuts and sections; the menu springs open and works fully from the keyboard.',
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
  overlay: 224,
  Demo: DropdownDemo,
  Thumb: DropdownThumb,
  usage: (values) => snippet(variations.plain, attrs(dropdown, values)),
  examples: (['shortcuts', 'descriptions', 'sections', 'disabled'] as const).map((id) => {
    const v = variations[id]
    return {
      id,
      title: v.title,
      description: v.description,
      code: snippet(v),
      Demo: () => (
        <Dropdown options={v.options} placeholder={v.placeholder} label={v.label} onHighlightChange={() => playHover()} />
      ),
    }
  }),
}

export default dropdown
