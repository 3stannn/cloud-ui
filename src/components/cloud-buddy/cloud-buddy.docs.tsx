// Docs for CloudBuddy: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { CloudBuddy, type CloudBuddyProps } from './cloud-buddy'

function CloudBuddyDemo({ options }: { options: OptionValues }) {
  const size = options.size as CloudBuddyProps['size']
  const shape = options.shape as CloudBuddyProps['shape']
  const follow = options.follow as CloudBuddyProps['follow']
  if (follow === 'cursor') {
    // The parent is the area it roams.
    return (
      <div className="flex h-64 w-112 max-w-full items-center justify-center">
        <CloudBuddy size={size} shape={shape} follow="cursor" />
      </div>
    )
  }
  return <CloudBuddy size={size} shape={shape} />
}

// Every body side by side, each with its own eyes and tricks.
function ShapesDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      {(['cloud', 'blob', 'drop', 'heart', 'flower'] as const).map((shape) => (
        <CloudBuddy key={shape} size="sm" shape={shape} />
      ))}
    </div>
  )
}

// The card on the home page stays quiet; only the preview plays the sounds.
function CloudBuddyThumb() {
  return <CloudBuddy sound={false} />
}

const cloudBuddy: ComponentEntry = {
  id: 'cloud-buddy',
  name: 'Cloud Buddy',
  category: 'Display',
  file: 'components/cloud-buddy/cloud-buddy.tsx',
  description:
    'A little cloud, blob, drop, heart or flower that watches your cursor, or floats after it. Click it and it hops, double-click it and it flips, shake the cursor and it blows apart and pulls itself back together.',
  sound: ['squish', 'pop'],
  options: [
    {
      id: 'shape',
      label: 'Shape',
      default: 'cloud',
      choices: [
        { value: 'cloud', label: 'Cloud' },
        { value: 'blob', label: 'Blob' },
        { value: 'drop', label: 'Drop' },
        { value: 'heart', label: 'Heart' },
        { value: 'flower', label: 'Flower' },
      ],
    },
    {
      id: 'follow',
      label: 'Follow',
      default: 'eyes',
      choices: [
        { value: 'eyes', label: 'Eyes' },
        { value: 'cursor', label: 'Cursor' },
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
  Demo: CloudBuddyDemo,
  Thumb: CloudBuddyThumb,
  examples: [
    {
      id: 'shapes',
      title: 'Shapes',
      description: 'Five bodies, the same eyes and tricks.',
      Demo: ShapesDemo,
      code: `import { CloudBuddy } from '@/components/cloud-buddy/cloud-buddy'

<CloudBuddy size="sm" shape="cloud" />
<CloudBuddy size="sm" shape="blob" />
<CloudBuddy size="sm" shape="drop" />
<CloudBuddy size="sm" shape="heart" />
<CloudBuddy size="sm" shape="flower" />`,
    },
  ],
  usage: (values) => `import { CloudBuddy } from '@/components/cloud-buddy/cloud-buddy'

<CloudBuddy${attrs(cloudBuddy, values)} />`,
}

export default cloudBuddy
