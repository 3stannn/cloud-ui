// Docs-only icon set: our own Cloud Icons. Where the hand-made set has the shape (sun, moon, play,
// close, check, volume, expand) it's used as is; the rest come from site-icons.ts.
// The exported names stay the docs' own, so call sites read the same.
import type { CSSProperties } from 'react'
import { glyph, CloudGlyph, cloudIcons, type CloudIconShape } from '@/components/cloud-icon/cloud-icon'
import { siteIcons } from './site-icons'

export interface IconProps {
  /** Width and height in px. Default 12. */
  size?: number
  width?: number
  height?: number
  className?: string
  style?: CSSProperties
}

const COPY = siteIcons.copy.from

function make(shape: CloudIconShape) {
  return function Icon({ size, width, height, className, style }: IconProps) {
    return <CloudGlyph icon={shape} size={size ?? width ?? height ?? 12} className={className} style={style} />
  }
}

export const ArrowRight = make(siteIcons.arrowRight)
export const Check = make(glyph(...cloudIcons.add.to))
export const Copy = make(siteIcons.copy)
export const SoundOn = make(glyph(...cloudIcons.volume.from))
export const SoundOff = make(glyph(...cloudIcons.volume.to))
export const Sun = make(glyph(...cloudIcons.theme.from))
export const Moon = make(glyph(...cloudIcons.theme.to))
export const Code = make(siteIcons.code)
export const Search = make(siteIcons.search)
export const Download = make(siteIcons.download)
export const Expand = make(glyph(...cloudIcons.expand.from))
export const Close = make(glyph(...cloudIcons.menu.to))
export const ChevronRight = make(siteIcons.chevronRight)
export const Play = make(glyph(...cloudIcons.play.from))
export const Lock = make(glyph(...cloudIcons.lock.from))

/* ───────── Icons that morph ───────── */

const COPIED: CloudIconShape = { from: COPY, to: cloudIcons.add.to, match: 'nearest' }

/** Copy that folds into a check once copied. */
export function CopyCheck({ copied, size = 12, className }: { copied: boolean } & IconProps) {
  return <CloudGlyph icon={COPIED} on={copied} size={size} className={className} />
}

/** Sun in dark mode (switch to light), moon in light mode (switch to dark), morphing between them. */
export function ThemeIcon({ dark, size = 16, className }: { dark: boolean } & IconProps) {
  return <CloudGlyph icon={cloudIcons.theme} on={!dark} size={size} className={className} />
}
