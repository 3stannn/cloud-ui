#!/usr/bin/env node
// Copy ThockUI components, sounds or hooks, with everything they import, into another project.
//
//   npm run add -- button --to ../my-app/src
//   npm run add -- click --to ../my-app/src
//   npm run add -- use-sound --to ../my-app/src
//   npm run add -- all --to ../my-app/src
//   npm run add -- --list
//
// Every component and sound has its own folder (src/components/<name>/, src/sounds/<name>/).
// Adding one copies its folder (minus the *.docs files, which are for the docs site) plus
// every library file those import, keeping the same paths.
//
// --to is the folder your "@/..." alias points at (default ./src of the current folder).
// Existing files are skipped unless you pass --force.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, posix, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src')
const THEME = 'styles/thock-ui.css'

const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const toIndex = args.indexOf('--to')
const target = resolve(toIndex >= 0 ? args[toIndex + 1] ?? '' : 'src')
const names = args.filter((a, i) => !a.startsWith('--') && i !== toIndex + 1)

const isLibraryFile = (f) => /\.(tsx?|css)$/.test(f) && !/\.docs\.tsx?$/.test(f)
const folders = (dir) =>
  existsSync(join(SRC, dir)) ? readdirSync(join(SRC, dir)).filter((d) => statSync(join(SRC, dir, d)).isDirectory()) : []
const filesIn = (dir) => readdirSync(join(SRC, dir)).filter(isLibraryFile).map((f) => `${dir}/${f}`)

const components = folders('components')
const sounds = folders('sounds')
const hooks = readdirSync(join(SRC, 'hooks')).filter(isLibraryFile).map((f) => f.replace(/\.tsx?$/, ''))

if (flag('--list') || names.length === 0) {
  console.log('Components:', components.join(', ') || '(none yet)')
  console.log('Sounds:    ', sounds.join(', ') || '(none yet)')
  console.log('Hooks:     ', hooks.join(', '))
  console.log('\nUsage: npm run add -- <name...> [--to <your-app>/src] [--force]')
  process.exit(names.length === 0 && !flag('--list') ? 1 : 0)
}

/** The files to start from for a name. */
function filesFor(name) {
  if (name === 'theme') return [THEME]
  // A name can be both a component and its sound (e.g. slider): copy both.
  const found = [
    ...(components.includes(name) ? filesIn(`components/${name}`) : []),
    ...(sounds.includes(name) ? filesIn(`sounds/${name}`) : []),
  ]
  if (found.length) return found
  const hook = readdirSync(join(SRC, 'hooks')).find((f) => f.replace(/\.tsx?$/, '') === name)
  return hook ? [`hooks/${hook}`] : undefined
}

function resolveImport(spec, from) {
  let base
  if (spec.startsWith('@/')) base = spec.slice(2)
  else if (spec.startsWith('.')) base = posix.normalize(posix.join(posix.dirname(from), spec))
  else return undefined
  return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((p) => existsSync(join(SRC, p)) && statSync(join(SRC, p)).isFile())
}

const files = new Set([THEME])
const packages = new Set()

function visit(file) {
  if (files.has(file) && file !== THEME) return
  files.add(file)
  const code = readFileSync(join(SRC, file), 'utf8')
  for (const [, spec] of code.matchAll(/(?:from\s+|(?<!@)import\s+)['"]([^'"]+)['"]/g)) {
    const dep = resolveImport(spec, file)
    if (dep) visit(dep)
    else if (!spec.startsWith('.') && !spec.startsWith('@/')) {
      const pkg = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
      if (pkg !== 'react' && pkg !== 'react-dom') packages.add(pkg)
    }
  }
}

const wanted = names.includes('all') ? [...components, ...sounds] : names
for (const name of wanted) {
  const start = filesFor(name)
  if (!start) {
    console.error(`Unknown component, sound or hook: ${name}. Run with --list to see names.`)
    process.exit(1)
  }
  start.forEach(visit)
}

let copied = 0
for (const file of [...files].sort()) {
  const to = join(target, file)
  const shown = relative(process.cwd(), to)
  if (existsSync(to) && !flag('--force')) {
    console.log(`  skip  ${shown} (exists)`)
    continue
  }
  mkdirSync(dirname(to), { recursive: true })
  copyFileSync(join(SRC, file), to)
  console.log(`  add   ${shown}`)
  copied++
}

console.log(`\n${copied} file(s) copied.`)
if (packages.size) console.log(`Install: npm i ${[...packages].join(' ')}`)
console.log(`Import the tokens once, after Tailwind:  @import "tailwindcss";  @import "./styles/thock-ui.css";`)
console.log(`Imports use the "@/" alias for src/ (tsconfig "paths" + your bundler's alias).`)
