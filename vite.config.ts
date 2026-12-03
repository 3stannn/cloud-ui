import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { proComponentOf } from './pro-components.ts'

/**
 * Keeps Pro source off the docs site. The copy buttons read every library file as ?raw text; for a
 * Pro component that text is cut down to its import lines, so the site can still list the files it
 * pulls in and the packages it needs, but the code itself is not in the bundle.
 */
function lockPro(): Plugin {
  return {
    name: 'cloud-ui-lock-pro',
    enforce: 'pre',
    load(id) {
      const [path, query] = id.split('?')
      if (!query?.split('&').includes('raw') || !proComponentOf(path)) return
      // One `import '…'` line per specifier, so multi-line imports survive too.
      const code = readFileSync(path, 'utf8')
      const specs = [...code.matchAll(/(?:from\s+|(?<!@)import\s+)['"]([^'"]+)['"]/g)].map((m) => m[1])
      const imports = [...new Set(specs)].map((s) => `import '${s}'`).join('\n')
      return `export default ${JSON.stringify(imports)}`
    },
  }
}

export default defineConfig({
  plugins: [lockPro(), react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
