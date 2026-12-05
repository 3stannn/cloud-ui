// Shapes of the docs entries that each component and sound folder exports from its *.docs file.
import type { ComponentType } from 'react'
import type { Sound } from '@/lib/sound'

export type OptionValues = Record<string, string>

/* ───────── Components ───────── */

export const componentCategories = ['Actions', 'Controls', 'Forms', 'Navigation', 'Overlays', 'Display', 'Layout', 'Status'] as const
export type ComponentCategory = (typeof componentCategories)[number]

export interface ComponentOption {
  id: string
  label: string
  choices: { value: string; label: string }[]
  /** Left out of the usage snippet when picked. */
  default: string
}

export interface ComponentEntry {
  id: string
  name: string
  category: ComponentCategory
  /** Main source file, relative to src/, e.g. 'components/button/button.tsx'. */
  file: string
  description: string
  /** Controls shown under the preview; their values go to the demo and the usage snippet. */
  options: ComponentOption[]
  Demo: ComponentType<{ options: OptionValues }>
  /** What its card on the Components page shows, if not the Demo (e.g. a menu shown open). Live, with its sound. */
  Thumb?: ComponentType
  /**
   * Room in px a menu or panel needs past the demo's edge when it opens (e.g. a Dropdown's list).
   * The page preview keeps that much clear above and below, so the demo stays centered and the
   * open menu still fits inside. Cards ignore it: their menus float over the grid.
   */
  overlay?: number
  /** The usage snippet for the picked options. */
  usage: (options: OptionValues) => string
  /** Id of the sound it plays (a SoundEntry id, e.g. 'click'), or several, if any. Sounds are added only when asked for. */
  sound?: string | string[]
  /** Fixed setups shown one under another below the Code, each with its own preview and snippet. */
  examples?: ComponentExample[]
}

export interface ComponentExample {
  id: string
  title: string
  /** One short line under the title. */
  description?: string
  Demo: ComponentType
  /** Its usage snippet, importing from '@/…' like `usage` does. */
  code: string
  /** Room for an opening menu, like ComponentEntry.overlay. Falls back to the entry's. */
  overlay?: number
}

/** Props that differ from the defaults, as JSX attributes. */
export function attrs(entry: Pick<ComponentEntry, 'options'>, values: OptionValues) {
  return entry.options
    .filter((o) => values[o.id] && values[o.id] !== o.default)
    .map((o) => ` ${o.id}="${values[o.id]}"`)
    .join('')
}

export function defaultOptions(entry: ComponentEntry): OptionValues {
  return Object.fromEntries(entry.options.map((o) => [o.id, o.default]))
}

/* ───────── Sounds ───────── */

export const soundCategories = ['Actions', 'Feedback', 'Navigation', 'Notifications', 'Selection', 'Movement', 'Progress', 'System'] as const
export type SoundCategory = (typeof soundCategories)[number]

export interface SoundSpec {
  label: string
  value: string
}

export interface SoundEntry {
  id: string
  name: string
  category: SoundCategory
  /** One short line on what it sounds like and when to use it. */
  description: string
  /** Key numbers shown next to the description, e.g. Length and Pitch. */
  specs: SoundSpec[]
  /** When it plays, e.g. 'On select'. */
  trigger: string
  /** Main source file, relative to src/, e.g. 'sounds/click/click.ts'. */
  file: string
  sound: Sound<never>
}

export const ms = (seconds: number) => `${Math.round(seconds * 1000)}ms`
export const hz = (frequency: number) => `${Math.round(frequency)}Hz`
