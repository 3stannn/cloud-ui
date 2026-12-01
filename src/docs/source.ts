// Raw source of every library file, for the copy buttons. Paths are relative to src/.
// The *.docs files inside component and sound folders are for this site only, so they are left out.

const raw = import.meta.glob(
  [
    '../components/**/*.{ts,tsx,css}',
    '../sounds/**/*.{ts,css}',
    '../hooks/**/*.{ts,tsx}',
    '../lib/**/*.{ts,tsx}',
    '../styles/*.css',
    '!**/*.docs.{ts,tsx}',
  ],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>

export const sources: Record<string, string> = Object.fromEntries(
  Object.entries(raw).map(([path, code]) => [path.replace(/^\.\.\//, ''), code]),
)

/** Normalize a/b/../c and ./ segments. */
function normalize(path: string): string {
  const out: string[] = []
  for (const part of path.split('/')) {
    if (part === '..') out.pop()
    else if (part && part !== '.') out.push(part)
  }
  return out.join('/')
}

/** Turn an import specifier into a library file path, for '@/...' and './...' imports. */
function resolveImport(spec: string, from: string): string | undefined {
  let base: string
  if (spec.startsWith('@/')) base = spec.slice(2)
  else if (spec.startsWith('.')) base = normalize(`${from.split('/').slice(0, -1).join('/')}/${spec}`)
  else return undefined
  return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((p) => p in sources)
}

/** Every import specifier in a file, including side-effect imports like `import './button.css'`. */
const IMPORT = /(?:from\s+|(?<!@)import\s+)['"]([^'"]+)['"]/g

/** The file plus every library file it imports, depth first, the file itself first. */
export function withDeps(file: string): string[] {
  const seen: string[] = []
  const visit = (f: string) => {
    if (seen.includes(f) || !(f in sources)) return
    seen.push(f)
    for (const m of sources[f].matchAll(IMPORT)) {
      const dep = resolveImport(m[1], f)
      if (dep) visit(dep)
    }
  }
  visit(file)
  return seen
}

/** npm packages the files import (besides React). */
export function npmDeps(files: string[]): string[] {
  const deps = new Set<string>()
  for (const f of files) {
    for (const m of (sources[f] ?? '').matchAll(IMPORT)) {
      const spec = m[1]
      if (spec.startsWith('.') || spec.startsWith('@/')) continue
      const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
      if (name !== 'react' && name !== 'react-dom') deps.add(name)
    }
  }
  return [...deps]
}
