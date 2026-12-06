// Docs for Logo Trace Loader: the live demo and its entry on the Components page. Not part of what gets copied.
import { useEffect, useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Button } from '@/components/button/button'
import { LogoTraceLoader, type LogoTraceLoaderProps } from './logo-trace-loader'

function LogoTraceLoaderDemo({ options }: { options: OptionValues }) {
  const [done, setDone] = useState(false)
  // Settle for a moment, then load again, so the replay shows both states.
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setDone(false), 1600)
    return () => clearTimeout(t)
  }, [done])

  return (
    <div className="flex flex-col items-center gap-8">
      <LogoTraceLoader size={options.size as LogoTraceLoaderProps['size']} done={done} />
      <Button variant="soft" size="sm" onClick={() => setDone(true)} disabled={done}>
        Finish loading
      </Button>
    </div>
  )
}

/** The card: just the loader, large, looping. */
function LogoTraceLoaderThumb() {
  return <LogoTraceLoader size="lg" />
}

const logoTraceLoader: ComponentEntry = {
  id: 'logo-trace-loader',
  name: 'Logo Trace Loader',
  category: 'Status',
  file: 'components/logo-trace-loader/logo-trace-loader.tsx',
  description: 'A traced logo loader that resolves into a filled mark. A stroke laps the cloud, draws all of it, then fills in.',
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
  Demo: LogoTraceLoaderDemo,
  Thumb: LogoTraceLoaderThumb,
  usage: (values) => `import { LogoTraceLoader } from '@/components/logo-trace-loader/logo-trace-loader'

<LogoTraceLoader${attrs(logoTraceLoader, values)} />

// Settle on the filled mark once loaded
<LogoTraceLoader done={!loading} />`,
}

export default logoTraceLoader
