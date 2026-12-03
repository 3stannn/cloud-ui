import { useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from './chrome'
import { Dropdown } from '@/components/dropdown/dropdown'
import { playHover } from '@/sounds/hover/hover'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { playSquish } from '@/sounds/squish/squish'
import { cn } from '@/lib/cn'
import { CopyCheck } from './icons'
import { npmDeps, sources } from './source'

const TOKEN =
  /(\/\/.*$|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(import|from|export|default|function|return|const|let|if|else|for|of|in|new|type|interface|extends|as|typeof|keyof|null|undefined|true|false|async|await|satisfies)\b|(<\/?[A-Z][\w.]*|<\/?[a-z]+(?=[\s>/]))/gm

/** A tiny highlighter: comments (HTML ones too), strings, keywords, JSX tags. */
export function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of code.matchAll(TOKEN)) {
    const i = m.index ?? 0
    if (i > last) out.push(code.slice(last, i))
    const cls = m[1] ? 'code-comment' : m[2] ? 'code-string' : m[3] ? 'code-keyword' : 'code-tag'
    out.push(
      <span key={i} className={cls}>
        {m[0]}
      </span>,
    )
    last = i + m[0].length
  }
  out.push(code.slice(last))
  return out
}

export function CopyButton({ text, className, variant = 'quiet' }: { text: string; className?: string; variant?: 'quiet' | 'soft' }) {
  const { copied, copy } = useCopyToClipboard()
  return (
    <Button
      size="sm"
      variant={variant}
      onClick={async (e) => {
        // The copy icon morphs into a check once copied, so it squishes like a Cloud Icon.
        const button = e.currentTarget
        const wasCopied = copied
        if ((await copy(text)) && !wasCopied) playSquish(undefined, button)
      }}
      className={cn('gap-2 px-3', className)}
      leading={
        <CopyCheck copied={copied} />
      }
    >
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </Button>
  )
}

/** One snippet with a copy button. The button sits 8px in, so its radius is the snippet's radius minus 8px.
 *  `stacked` puts the copy button under the command (which wraps between words), for narrow spots. */
export function Snippet({
  code,
  className,
  radius = '16px',
  stacked = false,
}: {
  code: string
  className?: string
  radius?: string
  stacked?: boolean
}) {
  if (stacked) {
    return (
      <div style={{ '--snip-r': radius } as CSSProperties} className={cn('grid gap-0.5 rounded-(--snip-r) p-2', className)}>
        <pre className="whitespace-pre-wrap px-2 pt-2 font-mono text-[11px] leading-[1.6] text-cui-fg-2">
          <code>{highlight(code)}</code>
        </pre>
        <CopyButton text={code} className="justify-self-end rounded-[calc(var(--snip-r)-8px)]" />
      </div>
    )
  }
  return (
    <div
      style={{ '--snip-r': radius } as CSSProperties}
      className={cn('flex items-start gap-2 rounded-(--snip-r) bg-cui-soft py-2 pl-4 pr-2', className)}
    >
      <pre className="min-w-0 flex-1 whitespace-pre-wrap py-2 font-mono text-[11px] leading-[1.6] text-cui-fg-2 wrap-anywhere">
        <code>{highlight(code)}</code>
      </pre>
      <CopyButton text={code} className="rounded-[calc(var(--snip-r)-8px)]" />
    </div>
  )
}

/** Source of a library file and its dependencies, one tab per file. */
export function CodeViewer({ files, collapsedHeight = 416 }: { files: string[]; collapsedHeight?: number }) {
  const [active, setActive] = useState(files[0])
  const [expanded, setExpanded] = useState(false)
  const code = sources[active] ?? ''
  const long = code.split('\n').length > 22
  const packages = npmDeps(files)

  return (
    // No overflow-hidden: the file menu floats over the code below and must not be clipped.
    <div className="min-w-0 rounded-cui-card bg-cui-surface">
      {/* Controls sit 12px in from the card's corners, so they round at card radius minus 12px. */}
      <div className="border-b border-cui-line p-3">
        <Dropdown
          label="File"
          value={active}
          onValueChange={(f) => {
            setActive(f)
            setExpanded(false)
          }}
          onHighlightChange={() => playHover()}
          options={files.map((f) => ({ value: f, label: f.split('/').pop() ?? f }))}
          className="max-w-full [&>button]:rounded-[calc(var(--cui-card-radius)-12px)]"
        />
      </div>
      <div className="flex items-center justify-between gap-2 pl-4 pr-3 pt-3">
        <p className="min-w-0 text-[12px] text-cui-muted wrap-anywhere">src/{active}</p>
        <CopyButton text={code} className="shrink-0 rounded-[calc(var(--cui-card-radius)-12px)]" />
      </div>
      <div className="relative">
        <pre
          className={cn(
            'whitespace-pre-wrap px-4 pb-4 pt-2 font-mono text-[11px] leading-[1.6] text-cui-fg-2 wrap-anywhere',
            long && !expanded && 'overflow-hidden',
          )}
          style={{ maxHeight: expanded || !long ? undefined : collapsedHeight }}
        >
          <code>{highlight(code)}</code>
        </pre>
        {long && !expanded && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-cui-surface to-transparent" />
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 pl-4 pr-3">
        {packages.length > 0 ? (
          <p className="text-[12px] text-cui-muted">
            Also needs <code className="font-mono text-[12px] text-cui-fg-2">npm i {packages.join(' ')}</code>
          </p>
        ) : (
          <span />
        )}
        {long && (
          <Button size="sm" variant="soft" className="rounded-[calc(var(--cui-card-radius)-12px)]" onClick={() => setExpanded((e) => !e)}>
            {expanded ? 'Collapse' : 'Show all'}
          </Button>
        )}
      </div>
    </div>
  )
}
