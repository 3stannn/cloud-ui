// Brand icon set: our own Cloud Icons, from the hand-made set and site-icons.ts.
// Add an icon by mapping a name to its shape below.
import type { CSSProperties } from 'react'
import { glyph, CloudGlyph, cloudIcons, type CloudIconShape } from '@/components/cloud-icon/cloud-icon'
import { siteIcons } from '../site-icons'

const icons = {
  arrow: siteIcons.arrowRight,
  arrowUpRight: siteIcons.arrowUpRight,
  check: glyph(...cloudIcons.add.to),
  plus: glyph(...cloudIcons.add.from),
  plusCircle: siteIcons.plusCircle,
} satisfies Record<string, CloudIconShape>

export type IconName = keyof typeof icons

// Arrows point onward, so they follow the label; every other icon leads it.
export const isArrow = (name?: string) => name === 'arrow' || name === 'arrowUpRight'

export interface IconProps {
  name: IconName
  size?: number
  /** Kept for older call sites; the soft look sets its own weight. */
  strokeWidth?: number
  className?: string
  style?: CSSProperties
}

export default function Icon({ name, size = 16, className, style }: IconProps) {
  return <CloudGlyph icon={icons[name]} size={size} className={className} style={style} />
}
