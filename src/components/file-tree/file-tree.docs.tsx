// Docs for File Tree: the live demo and its entry on the Components page. Not part of what gets copied.
import { type ComponentEntry, type OptionValues } from '@/docs/entries'
import { useState } from 'react'
import { FileTree, moveNodes, type FileTreeNode, type FileTreeProps } from './file-tree'

const files: FileTreeNode[] = [
  {
    id: 'apps',
    name: 'apps',
    children: [
      {
        id: 'frontend',
        name: 'frontend',
        children: [
          { id: 'frontend/package.json', name: 'package.json' },
          { id: 'frontend/tsconfig.json', name: 'tsconfig.json' },
          {
            id: 'frontend/src',
            name: 'src',
            children: [
              { id: 'frontend/src/main.tsx', name: 'main.tsx' },
              { id: 'frontend/src/app.tsx', name: 'app.tsx' },
            ],
          },
        ],
      },
      {
        id: 'api',
        name: 'api',
        children: [
          { id: 'api/package.json', name: 'package.json' },
          { id: 'api/src', name: 'src', children: [{ id: 'api/src/server.ts', name: 'server.ts' }] },
        ],
      },
    ],
  },
  {
    id: 'packages',
    name: 'packages',
    children: [
      {
        id: 'react',
        name: 'react',
        children: [
          { id: 'react/package.json', name: 'package.json' },
          { id: 'react/src', name: 'src', children: [{ id: 'react/src/index.ts', name: 'index.ts' }] },
        ],
      },
    ],
  },
  { id: '.claude', name: '.claude', children: [{ id: '.claude/skills', name: 'skills', children: [] }] },
  { id: 'README.md', name: 'README.md' },
]

const open = ['apps', 'frontend', 'api', 'packages', 'react']

function FileTreeDemo({ options }: { options: OptionValues }) {
  // The tree only reports a drop; keeping the files in state is what makes them move.
  const [items, setItems] = useState(files)
  return (
    <FileTree
      // Remount when switching modes so the selection resets cleanly.
      key={options.selectionMode}
      items={items}
      onMove={options.drag === 'on' ? (move) => setItems((current) => moveNodes(current, move)) : undefined}
      defaultExpanded={open}
      defaultSelected={['frontend/package.json']}
      selectionMode={options.selectionMode as FileTreeProps['selectionMode']}
      size={options.size as FileTreeProps['size']}
      guides={options.guides === 'on'}
      className="w-64"
    />
  )
}

/** The card on the Components page: the tree at full size, cropped by the card's bottom edge. */
function FileTreeThumb() {
  return (
    <div className="h-32">
      <FileTree items={files} defaultExpanded={open} defaultSelected={['frontend/package.json']} size="sm" className="w-48" />
    </div>
  )
}

function usage(values: OptionValues) {
  const drag = values.drag === 'on'
  const props = [
    values.selectionMode !== 'single' && `selectionMode="${values.selectionMode}"`,
    values.size !== 'md' && `size="${values.size}"`,
    values.guides === 'off' && 'guides={false}',
    "defaultExpanded={['apps', 'frontend']}",
    drag && 'onMove={(move) => setFiles((files) => moveNodes(files, move))}',
    "onAction={(file) => console.log('open', file.id)}",
  ]
    .filter(Boolean)
    .map((p) => `\n  ${p}`)
    .join('')

  const imports = drag
    ? `import { useState } from 'react'\nimport { FileTree, moveNodes, type FileTreeNode } from '@/components/file-tree/file-tree'`
    : `import { FileTree, type FileTreeNode } from '@/components/file-tree/file-tree'`
  const state = drag ? `// The tree reports each drop; moveNodes applies it to your copy of the files.\nconst [files, setFiles] = useState(initialFiles)\n\n` : ''

  return `${imports}

// A node with children is a folder; one without is a file.
const ${drag ? 'initialFiles' : 'files'}: FileTreeNode[] = [
  {
    id: 'apps',
    name: 'apps',
    children: [
      {
        id: 'frontend',
        name: 'frontend',
        children: [
          { id: 'frontend/package.json', name: 'package.json' },
          { id: 'frontend/tsconfig.json', name: 'tsconfig.json' },
          { id: 'frontend/src', name: 'src', children: [{ id: 'frontend/src/main.tsx', name: 'main.tsx' }] },
        ],
      },
    ],
  },
  { id: 'README.md', name: 'README.md' },
]

${state}<FileTree
  items={files}${props}
/>`
}

const fileTree: ComponentEntry = {
  id: 'file-tree',
  name: 'File Tree',
  category: 'Display',
  file: 'components/file-tree/file-tree.tsx',
  description:
    'A folder tree that opens and closes like a file explorer. Folders slide to their natural height, guide lines join them to their contents, rows drag to new folders, and the arrow keys and type-to-find move through it.',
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
      id: 'selectionMode',
      label: 'Select',
      default: 'single',
      choices: [
        { value: 'none', label: 'None' },
        { value: 'single', label: 'One' },
        { value: 'multiple', label: 'Many' },
      ],
    },
    {
      id: 'drag',
      label: 'Drag',
      default: 'on',
      choices: [
        { value: 'on', label: 'On' },
        { value: 'off', label: 'Off' },
      ],
    },
    {
      id: 'guides',
      label: 'Guides',
      default: 'on',
      choices: [
        { value: 'on', label: 'On' },
        { value: 'off', label: 'Off' },
      ],
    },
  ],
  Demo: FileTreeDemo,
  Thumb: FileTreeThumb,
  usage,
}

export default fileTree
