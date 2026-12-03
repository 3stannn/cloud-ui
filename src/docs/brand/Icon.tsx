// Brand icon set: our own Soft Icons, from the hand-made set and site-icons.ts.
// Add an icon by mapping a name to its shape below.
import type { CSSProperties } from 'react'
import { glyph, SoftGlyph, softIcons, type SoftIconShape } from '@/components/soft-icon/soft-icon'
import { siteIcons } from '../site-icons'

const icons = {
  arrow: siteIcons.arrowRight,
  arrowUpRight: siteIcons.arrowUpRight,
  check: glyph(...softIcons.add.to),
  plus: glyph(...softIcons.add.from),
  plusCircle: siteIcons.plusCircle,
} satisfies Record<string, SoftIconShape>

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
  return <SoftGlyph icon={icons[name]} size={size} className={className} style={style} />
}
