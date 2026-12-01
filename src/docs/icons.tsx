// Docs-only icon set: our own Soft Icons. Where the hand-made set has the shape (sun, moon, play,
// close, check, volume, expand) it's used as is; the rest are Lucide paths (lucide.dev, ISC)
// drawn in the soft look. The exported names stay the docs' own, so call sites read the same.
import type { CSSProperties } from 'react'
import { glyph, SoftGlyph, softIcons, type SoftIconShape } from '@/components/soft-icon/soft-icon'

export interface IconProps {
  /** Width and height in px. Default 12. */
  size?: number
  width?: number
  height?: number
  className?: string
  style?: CSSProperties
}

const COPY = ['M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z', 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2']

function make(shape: SoftIconShape) {
  return function Icon({ size, width, height, className, style }: IconProps) {
    return <SoftGlyph icon={shape} size={size ?? width ?? height ?? 12} className={className} style={style} />
  }
}

export const ArrowRight = make(glyph('M5 12h14', 'm12 5 7 7-7 7'))
export const Check = make(glyph(...softIcons.add.to))
export const Copy = make(glyph(...COPY))
export const SoundOn = make(glyph(...softIcons.volume.from))
export const SoundOff = make(glyph(...softIcons.volume.to))
export const Sun = make(glyph(...softIcons.theme.from))
export const Moon = make(glyph(...softIcons.theme.to))
export const Code = make(glyph('m16 18 6-6-6-6', 'm8 6-6 6 6 6'))
export const Download = make(glyph('M12 15V3', 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm7 10 5 5 5-5'))
export const Expand = make(glyph(...softIcons.expand.from))
export const Close = make(glyph(...softIcons.menu.to))
export const ChevronRight = make(glyph('m9 18 6-6-6-6'))
export const Play = make(glyph(...softIcons.play.from))

/* ───────── Icons that morph ───────── */

const COPIED: SoftIconShape = { from: COPY, to: softIcons.add.to, match: 'nearest' }

/** Copy that folds into a check once copied. */
export function CopyCheck({ copied, size = 12, className }: { copied: boolean } & IconProps) {
  return <SoftGlyph icon={COPIED} on={copied} size={size} className={className} />
}

/** Sun in dark mode (switch to light), moon in light mode (switch to dark), morphing between them. */
export function ThemeIcon({ dark, size = 16, className }: { dark: boolean } & IconProps) {
  return <SoftGlyph icon={softIcons.theme} on={!dark} size={size} className={className} />
}
