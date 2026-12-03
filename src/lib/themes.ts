// Theme registry. Each id needs a matching [data-cui-theme='id'] block in styles/cloud-ui.css.

export type ThemeMode = 'light' | 'dark'

export interface ThemeDefinition {
  id: string
  label: string
  mode: ThemeMode
  /** Colors for previews and swatches; the real values live in CSS. */
  preview: { canvas: string; surface: string; fg: string; accent: string }
}

export const themes = [
  { id: 'light', label: 'Light', mode: 'light', preview: { canvas: '#ffffff', surface: '#f5f5f7', fg: '#0b0b0f', accent: '#2f5bff' } },
  { id: 'dark', label: 'Dark', mode: 'dark', preview: { canvas: '#0b0b0f', surface: '#131318', fg: '#f4f4f6', accent: '#6d8bff' } },
  { id: 'paper', label: 'Paper', mode: 'light', preview: { canvas: '#f4f4f4', surface: '#ffffff', fg: '#171717', accent: '#0a7d5a' } },
  { id: 'ember', label: 'Ember', mode: 'dark', preview: { canvas: '#000000', surface: '#0e0e0e', fg: '#f6f6f6', accent: '#ff9f43' } },
] as const satisfies readonly ThemeDefinition[]

export type ThemeId = (typeof themes)[number]['id']
export type ThemePreference = ThemeId | 'system'

export const THEME_STORAGE_KEY = 'cloud-ui:theme'
export const ACCENT_STORAGE_KEY = 'cloud-ui:accent'

export function isThemeId(value: unknown): value is ThemeId {
  return themes.some((t) => t.id === value)
}

export function modeOf(id: ThemeId): ThemeMode {
  return themes.find((t) => t.id === id)?.mode ?? 'light'
}

/** Pick black or white text for a background, whichever has more contrast. */
export function readableOn(hex: string): '#ffffff' | '#0b0b0f' {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return '#ffffff'
  const n = parseInt(m[1], 16)
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
  const vsWhite = 1.05 / (L + 0.05)
  const vsInk = (L + 0.05) / 0.0545
  return vsWhite >= vsInk ? '#ffffff' : '#0b0b0f'
}

/** Write a theme (and optional custom accent) onto an element, <html> by default. */
export function applyTheme(id: ThemeId, accent: string | null = null, root: HTMLElement = document.documentElement) {
  const mode = modeOf(id)
  // Swap every color at once: suspend transitions so components don't fade in one by one.
  root.setAttribute('data-cui-theme-instant', '')
  root.dataset.cuiTheme = id
  root.dataset.cuiMode = mode
  if (accent) {
    root.style.setProperty('--cui-accent', accent)
    root.style.setProperty('--cui-on-accent', readableOn(accent))
  } else {
    root.style.removeProperty('--cui-accent')
    root.style.removeProperty('--cui-on-accent')
  }
  void root.offsetHeight // flush styles with transitions off
  root.removeAttribute('data-cui-theme-instant')
}
