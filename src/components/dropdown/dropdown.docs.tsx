// Docs for Dropdown: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { CloudGlyph, cloudIcons, glyph } from '@/components/cloud-icon/cloud-icon'
import { playHover } from '@/sounds/hover/hover'
import { Dropdown, DropdownMenu, type DropdownOption, type DropdownProps } from './dropdown'

/* Sample row icons in the soft Cloud look: Lucide shapes on a 24 grid, one path per part. */
const paths = {
  list: ['M8 5h13', 'M8 12h13', 'M8 19h13', 'M3 5h.01', 'M3 12h.01', 'M3 19h.01'],
  grid: ['M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M15 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M15 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1z', 'M4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1z'],
  board: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M9 3v18', 'M15 3v18'],
  globe: ['M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z', 'M12 2a14.5 14.5 0 0 0 0 20a14.5 14.5 0 0 0 0-20', 'M2 12h20'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8z', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  lock: cloudIcons.lock.from,
  inbox: ['M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z', 'M22 12h-6l-2 3h-4l-2-3H2'],
  file: ['M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z', 'M14 2v4a2 2 0 0 0 2 2h4'],
  archive: ['M4 3h16a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8', 'M10 12h4'],
  trash: ['M3 6h18', 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6', 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2'],
}

function I({ d }: { d: string[] }) {
  return <CloudGlyph icon={glyph(...d)} size={16} />
}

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
  icons: {
    title: 'With icons and shortcuts',
    description: 'An icon before each label and its keyboard shortcut at the end.',
    label: 'View as',
    placeholder: 'View as',
    options: [
      { value: 'list', label: 'List', icon: <I d={paths.list} />, shortcut: '⌘1' },
      { value: 'grid', label: 'Grid', icon: <I d={paths.grid} />, shortcut: '⌘2' },
      { value: 'board', label: 'Board', icon: <I d={paths.board} />, shortcut: '⌘3' },
    ],
    code: `[
  { value: 'list', label: 'List', icon: <ListIcon />, shortcut: '⌘1' },
  { value: 'grid', label: 'Grid', icon: <GridIcon />, shortcut: '⌘2' },
  { value: 'board', label: 'Board', icon: <BoardIcon />, shortcut: '⌘3' },
]`,
  },
  descriptions: {
    title: 'With descriptions',
    description: 'A quieter second line under each label.',
    label: 'Visibility',
    placeholder: 'Visibility',
    options: [
      { value: 'public', label: 'Public', description: 'Anyone with the link', icon: <I d={paths.globe} /> },
      { value: 'team', label: 'Team', description: 'Only people in your team', icon: <I d={paths.users} /> },
      { value: 'private', label: 'Private', description: 'Only you', icon: <I d={paths.lock} /> },
    ],
    code: `[
  { value: 'public', label: 'Public', description: 'Anyone with the link', icon: <GlobeIcon /> },
  { value: 'team', label: 'Team', description: 'Only people in your team', icon: <UsersIcon /> },
  { value: 'private', label: 'Private', description: 'Only you', icon: <LockIcon /> },
]`,
  },
  sections: {
    title: 'With sections',
    description: 'Rows grouped under headings, with a destructive row in its own group.',
    label: 'Move to',
    placeholder: 'Move to',
    options: [
      { value: 'inbox', label: 'Inbox', section: 'Folders', icon: <I d={paths.inbox} /> },
      { value: 'drafts', label: 'Drafts', section: 'Folders', icon: <I d={paths.file} /> },
      { value: 'archive', label: 'Archive', section: 'Folders', icon: <I d={paths.archive} /> },
      { value: 'trash', label: 'Trash', section: 'Danger zone', description: 'Deleted after 30 days', icon: <I d={paths.trash} />, danger: true },
    ],
    code: `[
  { value: 'inbox', label: 'Inbox', section: 'Folders', icon: <InboxIcon /> },
  { value: 'drafts', label: 'Drafts', section: 'Folders', icon: <FileIcon /> },
  { value: 'archive', label: 'Archive', section: 'Folders', icon: <ArchiveIcon /> },
  { value: 'trash', label: 'Trash', section: 'Danger zone', description: 'Deleted after 30 days', icon: <TrashIcon />, danger: true },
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
  description: 'Pick one value from a short list. Rows can carry icons, descriptions, shortcuts and sections; the menu springs open and works fully from the keyboard.',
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
  examples: (['icons', 'descriptions', 'sections', 'disabled'] as const).map((id) => {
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
