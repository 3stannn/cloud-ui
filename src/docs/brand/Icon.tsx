// Brand icon set: our own Soft Icons, drawn from Lucide paths (lucide.dev, ISC) in the soft look.
// Add an icon by mapping a name to its paths below.
import type { CSSProperties } from 'react'
import { glyph, SoftGlyph, softIcons, type SoftIconShape } from '@/components/soft-icon/soft-icon'

const icons = {
  arrow: glyph('M5 12h14', 'm12 5 7 7-7 7'),
  arrowUpRight: glyph('M7 7h10v10', 'M7 17 17 7'),
  check: glyph(...softIcons.add.to),
  plus: glyph(...softIcons.add.from),
  // A filled disc with the plus cut out of it.
  plusCircle: glyph('M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0Z', 'M8 12h8', 'M12 8v8'),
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
