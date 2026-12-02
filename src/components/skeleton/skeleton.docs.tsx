// Docs for Skeleton: the live demo and its entry on the Components page. Not part of what gets copied.
import { type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Skeleton, type SkeletonProps } from './skeleton'

function SkeletonDemo({ options }: { options: OptionValues }) {
  const animation = options.animation as SkeletonProps['animation']
  return (
    <div aria-busy="true" aria-label="Loading" className="flex w-72 flex-col gap-4">
      <div className="flex items-center gap-3">
        <Skeleton animation={animation} className="size-12 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton animation={animation} className="h-3 w-32 rounded-full" />
          <Skeleton animation={animation} className="h-3 w-20 rounded-full" />
        </div>
      </div>
      <Skeleton animation={animation} className="h-32 w-full rounded-2xl" />
      <div className="flex flex-col gap-2">
        <Skeleton animation={animation} className="h-3 w-full rounded-full" />
        <Skeleton animation={animation} className="h-3 w-4/5 rounded-full" />
      </div>
    </div>
  )
}

const skeleton: ComponentEntry = {
  id: 'skeleton',
  name: 'Skeleton',
  category: 'Status',
  file: 'components/skeleton/skeleton.tsx',
  description: 'Gray placeholders in the shape of content that is still loading, with a soft shimmer or pulse.',
  options: [
    {
      id: 'animation',
      label: 'Motion',
      default: 'shimmer',
      choices: [
        { value: 'shimmer', label: 'Shimmer' },
        { value: 'pulse', label: 'Pulse' },
        { value: 'none', label: 'None' },
      ],
    },
  ],
  Demo: SkeletonDemo,
  usage: (values) => {
    const a = values.animation !== 'shimmer' ? ` animation="${values.animation}"` : ''
    return `import { Skeleton } from '@/components/skeleton/skeleton'

<div aria-busy="true" aria-label="Loading" className="flex w-72 flex-col gap-4">
  <div className="flex items-center gap-3">
    <Skeleton${a} className="size-12 rounded-full" />
    <div className="flex flex-1 flex-col gap-2">
      <Skeleton${a} className="h-3 w-32 rounded-full" />
      <Skeleton${a} className="h-3 w-20 rounded-full" />
    </div>
  </div>
  <Skeleton${a} className="h-32 w-full rounded-2xl" />
</div>`
  },
}

export default skeleton
