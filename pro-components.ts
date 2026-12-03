/**
 * Pro components are sold with the Pro license. Their source never ships in the free npm package
 * (vite.lib.config.ts) or as text on the docs site (vite.config.ts).
 * Keep in step with the components isPro() marks in the docs (src/docs/entries.ts).
 */
export const proComponents = [
  'cloud-buddy',
  'color-picker',
  'dot-matrix-loader',
  'dropdown',
  'like-button',
  'number-field',
  'otp-input',
  'rating',
  'rim-button',
  'rolling-counter',
  'select',
  'slider',
]

/** The Pro component a module path belongs to, if any. */
export const proComponentOf = (id: string) =>
  proComponents.find((p) => id.replaceAll('\\', '/').includes(`/src/components/${p}/`))
