// Docs for Dot Matrix Loader: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { DotMatrixLoader, dotMatrixPatterns, type DotMatrixLoaderProps } from './dot-matrix-loader'

/** Every pattern side by side, each named under its loader. */
function DotMatrixLoaderDemo({ options }: { options: OptionValues }) {
  return (
    <div className="grid grid-cols-3 gap-x-12 gap-y-8">
      {dotMatrixPatterns.map((pattern) => (
        <div key={pattern} className="flex flex-col items-center gap-3">
          <DotMatrixLoader pattern={pattern} size={options.size as DotMatrixLoaderProps['size']} />
          <span className="text-[12px] font-medium leading-none capitalize text-muted">{pattern}</span>
        </div>
      ))}
    </div>
  )
}

const dotMatrixLoader: ComponentEntry = {
  id: 'dot-matrix-loader',
  name: 'Dot Matrix Loader',
  category: 'Status',
  file: 'components/dot-matrix-loader/dot-matrix-loader.tsx',
  description: 'Something is loading: a grid of dots that flare in a pattern, from a sweep or a spiral to falling rain.',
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
  ],
  Demo: DotMatrixLoaderDemo,
  usage: (values) => `import { DotMatrixLoader } from '@/components/dot-matrix-loader/dot-matrix-loader'

// pattern: ${dotMatrixPatterns.map((p) => `'${p}'`).join(' | ')}
<DotMatrixLoader pattern="spin"${attrs(dotMatrixLoader, values)} />`,
  pro: true,
}

export default dotMatrixLoader
