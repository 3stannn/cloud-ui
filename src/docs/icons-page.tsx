// The Icons page: the hand-made Cloud Icon set, then the other icons the site uses.
import { useEffect } from 'react'
import { CloudGlyph, CloudIcon, cloudIcons } from '@/components/cloud-icon/cloud-icon'
import { siteIcons } from './site-icons'

const SET: { key: keyof typeof cloudIcons; from: string; to: string }[] = [
  { key: 'menu', from: 'Menu', to: 'Close' },
  { key: 'play', from: 'Play', to: 'Pause' },
  { key: 'theme', from: 'Sun', to: 'Moon' },
  { key: 'spark', from: 'Bolt', to: 'Flame' },
  { key: 'lock', from: 'Lock', to: 'Unlock' },
  { key: 'expand', from: 'Expand', to: 'Collapse' },
  { key: 'music', from: 'Music', to: 'Headphones' },
  { key: 'add', from: 'Add', to: 'Added' },
  { key: 'volume', from: 'Volume', to: 'Mute' },
]

/** One icon on its own square: 80px, rounded 16px, on the surface gray. */
const TILE = 'size-20 rounded-2xl bg-cui-surface text-cui-fg hover:bg-cui-surface-hover [&>svg]:size-6'

/** 'arrowUpRight' → 'Arrow up right'. */
const nameOf = (key: string) => key.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`).replace(/^\w/, (c) => c.toUpperCase())

export default function IconsPage() {
  useEffect(() => {
    document.title = 'Icons · CloudUI'
    return () => {
      document.title = 'CloudUI'
    }
  }, [])

  return (
    <div className="container wide pt-4 md:pt-8">
      <h1 className="text-[24px] font-bold leading-[1.15] tracking-[-0.02em]">Icons</h1>
      <p className="mt-2 max-w-[60ch] text-[12px] text-cui-muted text-pretty">Familiar controls with a softer touch. Press any icon to watch it morph into its other state on a spring.</p>

      <section aria-labelledby="set-title" className="mt-12">
        <h2 id="set-title" className="text-[16px] font-bold">
          Why Cloud Icons?
        </h2>
        <p className="mt-1 text-[12px] text-cui-muted">Drawn to go together, so each part has a partner. Press one to watch it morph.</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {SET.map((item) => (
            <li key={item.key}>
              <CloudIcon icon={cloudIcons[item.key]} aria-label={item.from} data-tooltip={item.from} className={TILE} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="site-title" className="mt-12">
        <h2 id="site-title" className="text-[16px] font-bold">
          Used on this site
        </h2>
        <p className="mt-1 text-[12px] text-cui-muted">The other icons around CloudUI: arrows, copy, code and the Docs pages.</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {Object.entries(siteIcons).map(([key, icon]) => (
            <li key={key} role="img" aria-label={nameOf(key)} data-tooltip={nameOf(key)} className={`inline-flex items-center justify-center transition-colors duration-300 ${TILE}`}>
              <CloudGlyph icon={icon} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
