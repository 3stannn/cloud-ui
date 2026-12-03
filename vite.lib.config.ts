// Builds the npm package (cloudui-react) into lib/. The docs site keeps using vite.config.ts.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import dts from 'vite-plugin-dts'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const external = [...Object.keys(pkg.peerDependencies ?? {}), ...Object.keys(pkg.dependencies ?? {})]

/**
 * Writes lib/styles.css, the file users import with `@import "cloudui-react/styles"` after
 * `@import "tailwindcss"`: the theme tokens, any component CSS (e.g. rim-button.css), and an
 * @source line so the user's Tailwind generates the classes the components use.
 */
function styles(): Plugin {
  return {
    name: 'cloud-ui-styles',
    // After Vite's own CSS plugin, so the component CSS it extracts is already in the bundle.
    enforce: 'post',
    generateBundle(_, bundle) {
      let componentCss = ''
      for (const [name, file] of Object.entries(bundle)) {
        if (file.type === 'asset' && name.endsWith('.css')) {
          componentCss += String(file.source)
          delete bundle[name]
        }
      }
      const tokens = readFileSync(new URL('./src/styles/cloud-ui.css', import.meta.url), 'utf8')
      this.emitFile({
        type: 'asset',
        fileName: 'styles.css',
        source: `/* cloud-ui styles. Use after @import "tailwindcss"; */\n\n@source "./index.js";\n\n${tokens}\n${componentCss}`,
      })
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    dts({
      include: ['src'],
      exclude: ['src/docs', 'src/main.tsx', 'src/**/*.docs.tsx'],
      entryRoot: 'src',
    }),
    styles(),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  publicDir: false,
  build: {
    outDir: 'lib',
    emptyOutDir: true,
    lib: {
      entry: 'src/index.ts',
      formats: ['es'],
      fileName: 'index',
    },
    rollupOptions: {
      external: (id) => external.some((dep) => id === dep || id.startsWith(`${dep}/`)),
      // Components use hooks and Web Audio, so they run on the client (Next.js App Router).
      output: { banner: '"use client";' },
    },
  },
})
