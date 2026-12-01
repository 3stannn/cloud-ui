// Everything listed on the docs site.
//
// Each component and sound lives in its own folder with only the files it needs:
//
//   src/components/<name>/<name>.tsx        the component (what people copy)
//   src/components/<name>/<name>.css        only if it needs its own CSS (import it from <name>.tsx)
//   src/components/<name>/<name>.docs.tsx   its demo and docs entry: export default a ComponentEntry
//
//   src/sounds/<name>/<name>.ts             the sound, made with defineSound()
//   src/sounds/<name>/<name>.docs.tsx       its docs entry: export default a SoundEntry
//
// New folders are picked up here automatically. Nothing else to register.
import type { ComponentEntry, SoundEntry } from './entries'

export { componentCategories, defaultOptions, isPro, soundCategories } from './entries'
export type { ComponentCategory, ComponentEntry, SoundCategory, SoundEntry } from './entries'

const componentDocs = import.meta.glob<ComponentEntry>('../components/*/*.docs.tsx', { import: 'default', eager: true })
const soundDocs = import.meta.glob<SoundEntry>('../sounds/*/*.docs.{ts,tsx}', { import: 'default', eager: true })

const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name)

/** Components shown on the Components page, as cards that open /components/<id>. */
export const componentEntries: ComponentEntry[] = Object.values(componentDocs).sort(byName)

/** Sounds, named on the page of each component that plays one. */
export const sounds: SoundEntry[] = Object.values(soundDocs).sort(byName)

export interface HookEntry {
  name: string
  file: string
  description: string
}

export const hookEntries: HookEntry[] = [
  { name: 'useTheme', file: 'hooks/use-theme.tsx', description: 'Theme, mode and accent, with a circle-reveal switch. Also exports ThemeProvider and ThemeScope.' },
  { name: 'useSound', file: 'hooks/use-sound.ts', description: 'The select click plus the global on/off and volume, persisted.' },
  { name: 'useRovingFocus', file: 'hooks/use-roving-focus.ts', description: 'One Tab stop per group; arrow keys move through lists, rows and grids.' },
  { name: 'useIndicator', file: 'hooks/use-indicator.ts', description: 'Measures the active child so a pill or underline can glide to it.' },
  { name: 'useControllableState', file: 'hooks/use-controllable-state.ts', description: 'State that works controlled or uncontrolled, like native inputs.' },
  { name: 'useDisclosure', file: 'hooks/use-disclosure.ts', description: 'Open and closed state with stable handlers; closes on Escape.' },
  { name: 'useClickOutside', file: 'hooks/use-click-outside.ts', description: 'Runs a handler when a pointer goes down outside an element.' },
  { name: 'useMediaQuery', file: 'hooks/use-media-query.ts', description: 'Live result of any CSS media query.' },
  { name: 'useReducedMotion', file: 'hooks/use-reduced-motion.ts', description: 'True when the OS asks for less motion.' },
  { name: 'useLocalStorage', file: 'hooks/use-local-storage.ts', description: 'useState that persists to localStorage and syncs across tabs.' },
  { name: 'useCopyToClipboard', file: 'hooks/use-copy-to-clipboard.ts', description: 'Copies text and gives a copied flag that resets itself.' },
]
