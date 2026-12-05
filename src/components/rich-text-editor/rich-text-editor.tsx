import { useEffect, useId, useLayoutEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Tooltip } from '@/components/tooltip/tooltip'
import { useRovingFocus } from '@/hooks/use-roving-focus'
import { cn } from '@/lib/cn'
import './rich-text-editor.css'

/* ───────── Commands ───────── */

export type RichTextMark = 'bold' | 'italic' | 'underline' | 'strike' | 'code' | 'link'
export type RichTextBlock = 'paragraph' | 'h1' | 'h2' | 'h3' | 'quote' | 'codeBlock' | 'bulletList' | 'orderedList'
export type RichTextCommand = 'undo' | 'redo' | Exclude<RichTextMark, 'link'> | Exclude<RichTextBlock, 'paragraph'> | 'link' | 'clearFormatting' | 'clearContent'

export interface RichTextDetails {
  /** The plain text, one line per block. */
  text: string
  /** Characters, not counting line breaks. */
  characters: number
  words: number
}

// Lucide paths, drawn as 24 x 24 strokes.
const icons: Record<RichTextCommand | 'apply' | 'unlink', string[]> = {
  undo: ['M9 14 4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11'],
  redo: ['m15 14 5-5-5-5', 'M20 9H9.5a5.5 5.5 0 0 0 0 11H13'],
  bold: ['M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8'],
  italic: ['M19 4h-9', 'M14 20H5', 'M15 4 9 20'],
  underline: ['M6 4v6a6 6 0 0 0 12 0V4', 'M4 20h16'],
  strike: ['M16 4H9a3 3 0 0 0-2.83 4', 'M14 12a4 4 0 0 1 0 8H6', 'M4 12h16'],
  code: ['m16 18 6-6-6-6', 'm8 6-6 6 6 6'],
  h1: ['M4 12h8', 'M4 18V6', 'M12 18V6', 'm17 12 3-2v8'],
  h2: ['M4 12h8', 'M4 18V6', 'M12 18V6', 'M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1'],
  h3: ['M4 12h8', 'M4 18V6', 'M12 18V6', 'M17.5 10.5c1.7-1 3.5 0 3.5 1.5a2 2 0 0 1-2 2', 'M17 17.5c2 1.5 4 .3 4-1.5a2 2 0 0 0-2-2'],
  quote: ['M17 6H3', 'M21 12H8', 'M21 18H8', 'M3 12v6'],
  codeBlock: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z', 'm10 9-3 3 3 3', 'm14 15 3-3-3-3'],
  bulletList: ['M3 12h.01', 'M3 18h.01', 'M3 6h.01', 'M8 12h13', 'M8 18h13', 'M8 6h13'],
  orderedList: ['M10 12h11', 'M10 18h11', 'M10 6h11', 'M4 10h2', 'M4 6h1v4', 'M6 18H4c0-1 2-2 2-3s-1-1.5-2-1'],
  link: ['M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'],
  clearFormatting: ['M4 7V4h16v3', 'M5 20h6', 'M13 4 8 20', 'm15 15 5 5', 'm20 15-5 5'],
  clearContent: ['M3 6h18', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2'],
  apply: ['M20 6 9 17l-5-5'],
  unlink: ['M18 6 6 18', 'm6 6 12 12'],
}

const isMac = typeof navigator !== 'undefined' && /Mac|iP(hone|ad)/.test(navigator.platform)
const MOD = isMac ? 'Cmd' : 'Ctrl'

const labels: Record<RichTextCommand, { label: string; keys?: string }> = {
  undo: { label: 'Undo', keys: `${MOD} Z` },
  redo: { label: 'Redo', keys: isMac ? 'Cmd Shift Z' : 'Ctrl Y' },
  bold: { label: 'Bold', keys: `${MOD} B` },
  italic: { label: 'Italic', keys: `${MOD} I` },
  underline: { label: 'Underline', keys: `${MOD} U` },
  strike: { label: 'Strikethrough', keys: `${MOD} Shift X` },
  code: { label: 'Inline code', keys: `${MOD} E` },
  h1: { label: 'Heading 1', keys: `${MOD} Alt 1` },
  h2: { label: 'Heading 2', keys: `${MOD} Alt 2` },
  h3: { label: 'Heading 3', keys: `${MOD} Alt 3` },
  quote: { label: 'Quote', keys: `${MOD} Shift B` },
  codeBlock: { label: 'Code block', keys: `${MOD} Alt C` },
  bulletList: { label: 'Bullet list', keys: `${MOD} Shift 8` },
  orderedList: { label: 'Numbered list', keys: `${MOD} Shift 7` },
  link: { label: 'Link', keys: `${MOD} K` },
  clearFormatting: { label: 'Clear formatting' },
  clearContent: { label: 'Clear all' },
}

/** The toolbar's buttons in order. `|` draws a divider. */
const defaultToolbar: (RichTextCommand | '|')[] = [
  'undo', 'redo', '|',
  'bold', 'italic', 'underline', 'strike', 'code', '|',
  'h1', 'h2', 'h3', 'quote', 'codeBlock', '|',
  'bulletList', 'orderedList', 'link', '|',
  'clearFormatting', 'clearContent',
]

const bubbleCommands: RichTextCommand[] = ['bold', 'italic', 'underline', 'strike', 'code', 'link']

const blockTags: Partial<Record<RichTextBlock, string>> = { h1: 'H1', h2: 'H2', h3: 'H3', quote: 'BLOCKQUOTE', codeBlock: 'PRE' }
const EMPTY = '<p><br></p>'

/* ───────── DOM helpers ───────── */

const exec = (command: string, value?: string) => document.execCommand(command, false, value)

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

function closest(node: Node | null, tags: string[], root: HTMLElement): HTMLElement | null {
  for (let n = node; n && n !== root; n = n.parentNode) {
    if (n instanceof HTMLElement && tags.includes(n.tagName)) return n
  }
  return null
}

/** The top-level block (a child of the editor) that holds a node. */
function topBlock(node: Node | null, root: HTMLElement): HTMLElement | null {
  for (let n = node; n && n !== root; n = n.parentNode) {
    if (n.parentNode === root) return n instanceof HTMLElement ? n : null
  }
  return null
}

/** Keeps only safe link targets: web, mail, phone and same-site paths. Adds https:// to bare domains. */
function cleanUrl(raw: string): string | null {
  const url = raw.trim()
  if (!url) return null
  if (/^(https?:|mailto:|tel:)/i.test(url) || /^[/#?]/.test(url)) return url
  if (/^[a-z][a-z\d+.-]*:/i.test(url)) return null
  return `https://${url}`
}

function readDetails(el: HTMLElement): RichTextDetails {
  const text = el.innerText.replace(/​/g, '').replace(/\n+$/, '')
  const trimmed = text.trim()
  return { text, characters: text.replace(/\n/g, '').length, words: trimmed ? trimmed.split(/\s+/).length : 0 }
}

interface Active {
  marks: Set<RichTextMark>
  block: RichTextBlock
  canUndo: boolean
  canRedo: boolean
}

const idle: Active = { marks: new Set(), block: 'paragraph', canUndo: false, canRedo: false }

/* ───────── Component ───────── */

export interface RichTextEditorProps {
  /** Starting HTML, for an uncontrolled editor. */
  defaultValue?: string
  /** The HTML, for a controlled editor. Pair it with onValueChange. */
  value?: string
  /** Called on every change with the HTML and its text, character and word counts. */
  onValueChange?: (html: string, details: RichTextDetails) => void
  placeholder?: string
  /** Names the editing area for screen readers. */
  'aria-label'?: string
  disabled?: boolean
  /** Shows the content, with no toolbar or editing. */
  readOnly?: boolean
  /** The toolbar's buttons in order, `|` for a divider. Pass false for no toolbar. */
  toolbar?: (RichTextCommand | '|')[] | false
  /** A small menu over selected text with the inline marks and a link. Default true. */
  bubbleMenu?: boolean
  /** Shows "120 characters, 24 words" in the footer. */
  showCount?: boolean
  /** Stops typing past this many characters. */
  maxLength?: number
  /** Left side of the footer, e.g. a hint or a save state. */
  footer?: ReactNode
  /** Goes on the outer card. Set a width here, e.g. 'w-full'. */
  className?: string
  /** Goes on the editing area, e.g. 'min-h-64 max-h-96'. */
  contentClassName?: string
}

/**
 * A rich text editor with a toolbar, a menu over selected text, markdown shortcuts
 * (`**bold**`, `# ` for a heading, `- ` for a list) and a character and word count.
 * Built on contenteditable, with no editor library. The value is HTML.
 */
export function RichTextEditor({
  defaultValue,
  value,
  onValueChange,
  placeholder = 'Start writing…',
  'aria-label': ariaLabel = 'Rich text editor',
  disabled = false,
  readOnly = false,
  toolbar = defaultToolbar,
  bubbleMenu = true,
  showCount = false,
  maxLength,
  footer,
  className,
  contentClassName,
}: RichTextEditorProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<HTMLDivElement>(null)
  const savedRange = useRef<Range | null>(null)
  const [active, setActive] = useState<Active>(idle)
  const [details, setDetails] = useState<RichTextDetails>({ text: '', characters: 0, words: 0 })
  const [bubble, setBubble] = useState<{ x: number; y: number } | null>(null)
  const [link, setLink] = useState<{ from: 'toolbar' | 'bubble'; url: string } | null>(null)
  const editable = !disabled && !readOnly
  const id = useId()

  const items = toolbar ? toolbar.filter((t): t is RichTextCommand => t !== '|') : []
  const roving = useRovingFocus({ count: items.length, orientation: 'horizontal' })

  /* Content in and out */

  const emit = () => {
    const el = editorRef.current
    if (!el) return
    if (!el.firstElementChild || el.innerHTML === '<br>') el.innerHTML = EMPTY
    const d = readDetails(el)
    setDetails(d)
    const blank = d.characters === 0 && el.childElementCount === 1 && el.firstElementChild!.tagName === 'P'
    onValueChange?.(blank ? '' : el.innerHTML, d)
  }

  useLayoutEffect(() => {
    const el = editorRef.current
    if (!el) return
    el.innerHTML = value ?? defaultValue ?? EMPTY
    if (!el.firstElementChild) el.innerHTML = EMPTY
    setDetails(readDetails(el))
    // Enter makes paragraphs, not divs.
    exec('defaultParagraphSeparator', 'p')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // A controlled value that changed from outside replaces the content.
  useLayoutEffect(() => {
    const el = editorRef.current
    if (!el || value === undefined) return
    const current = el.innerHTML === EMPTY ? '' : el.innerHTML
    if (value !== current) {
      el.innerHTML = value || EMPTY
      setDetails(readDetails(el))
    }
  }, [value])

  /* Selection: active marks, the saved range and the bubble menu */

  const refresh = () => {
    const el = editorRef.current
    const sel = document.getSelection()
    if (!el || !sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) return false
    const range = sel.getRangeAt(0)
    savedRange.current = range.cloneRange()

    const marks = new Set<RichTextMark>()
    if (document.queryCommandState('bold')) marks.add('bold')
    if (document.queryCommandState('italic')) marks.add('italic')
    // A link's own underline isn't the Underline mark.
    if (document.queryCommandState('underline') && closest(sel.anchorNode, ['U'], el)) marks.add('underline')
    if (document.queryCommandState('strikeThrough')) marks.add('strike')
    const node = sel.anchorNode
    if (closest(node, ['CODE'], el) && !closest(node, ['PRE'], el)) marks.add('code')
    if (closest(node, ['A'], el)) marks.add('link')

    const list = closest(node, ['UL', 'OL'], el)
    const block = list
      ? list.tagName === 'UL' ? 'bulletList' : 'orderedList'
      : ((Object.entries(blockTags).find(([, tag]) => closest(node, [tag!], el))?.[0] ?? 'paragraph') as RichTextBlock)

    setActive({ marks, block, canUndo: document.queryCommandEnabled('undo'), canRedo: document.queryCommandEnabled('redo') })

    if (bubbleMenu && editable && !range.collapsed && range.toString().trim()) {
      const box = range.getBoundingClientRect()
      const root = rootRef.current!.getBoundingClientRect()
      // Half the menu's widest form (the 256px link field plus its 4px padding), so it never leaves the card.
      const half = 136
      const x = Math.min(Math.max(box.left + box.width / 2 - root.left, half), root.width - half)
      setBubble({ x, y: box.top - root.top - 8 })
    } else {
      setBubble(null)
    }
    return true
  }

  useEffect(() => {
    const onChange = () => {
      if (!refresh() && link?.from !== 'bubble') setBubble(null)
    }
    document.addEventListener('selectionchange', onChange)
    return () => document.removeEventListener('selectionchange', onChange)
  })

  /** Puts focus and the last selection back in the editor before a command. */
  const restore = () => {
    const el = editorRef.current!
    // Read the range first: focusing the editor fires its own selection update and replaces it.
    const range = savedRange.current
    const sel = document.getSelection()
    const outside = !sel || !el.contains(sel.anchorNode) || document.activeElement !== el
    el.focus({ preventScroll: true })
    if (range && sel && outside) {
      sel.removeAllRanges()
      sel.addRange(range)
    }
  }

  const changed = () => {
    emit()
    refresh()
  }

  /* Commands */

  const setBlock = (block: Exclude<RichTextBlock, 'paragraph'>) => {
    if (block === 'bulletList') exec('insertUnorderedList')
    else if (block === 'orderedList') exec('insertOrderedList')
    else exec('formatBlock', active.block === block ? '<p>' : `<${blockTags[block]!.toLowerCase()}>`)
  }

  const toggleCode = () => {
    const el = editorRef.current!
    const sel = document.getSelection()!
    const code = closest(sel.anchorNode, ['CODE'], el)
    if (code && !closest(code, ['PRE'], el)) {
      const range = document.createRange()
      range.selectNode(code)
      sel.removeAllRanges()
      sel.addRange(range)
      exec('insertText', code.textContent ?? '')
    } else if (!sel.isCollapsed) {
      exec('insertHTML', `<code>${escapeHtml(sel.toString())}</code>`)
    }
  }

  const run = (command: RichTextCommand) => {
    if (!editable) return
    restore()
    switch (command) {
      case 'undo':
      case 'redo':
        exec(command)
        break
      case 'bold':
      case 'italic':
      case 'underline':
        exec(command)
        break
      case 'strike':
        exec('strikeThrough')
        break
      case 'code':
        toggleCode()
        break
      case 'link':
        openLink('toolbar')
        return
      case 'clearFormatting':
        exec('removeFormat')
        exec('unlink')
        if (active.block === 'bulletList') exec('insertUnorderedList')
        else if (active.block === 'orderedList') exec('insertOrderedList')
        else exec('formatBlock', '<p>')
        break
      case 'clearContent':
        exec('selectAll')
        exec('delete')
        if (editorRef.current!.innerHTML !== EMPTY) exec('formatBlock', '<p>')
        break
      default:
        setBlock(command)
    }
    changed()
  }

  /* Links */

  const openLink = (from: 'toolbar' | 'bubble') => {
    const el = editorRef.current!
    const anchor = closest(savedRange.current?.startContainer ?? null, ['A'], el)
    setLink({ from, url: anchor?.getAttribute('href') ?? '' })
  }

  const applyLink = (raw: string) => {
    const el = editorRef.current!
    restore()
    const sel = document.getSelection()!
    const anchor = closest(sel.anchorNode, ['A'], el)
    const url = cleanUrl(raw)
    if (anchor && sel.isCollapsed) {
      const range = document.createRange()
      range.selectNodeContents(anchor)
      sel.removeAllRanges()
      sel.addRange(range)
    }
    if (!url) exec('unlink')
    else if (sel.isCollapsed) exec('insertHTML', `<a href="${escapeHtml(url)}">${escapeHtml(raw.trim())}</a>`)
    else exec('createLink', url)
    setLink(null)
    setBubble(null)
    sel.collapseToEnd()
    changed()
  }

  const closeLink = () => {
    setLink(null)
    restore()
  }

  /* Markdown shortcuts */

  const blockShortcuts: [RegExp, Exclude<RichTextBlock, 'paragraph'>][] = [
    [/^#$/, 'h1'],
    [/^##$/, 'h2'],
    [/^###$/, 'h3'],
    [/^[-*+]$/, 'bulletList'],
    [/^1[.)]$/, 'orderedList'],
    [/^>$/, 'quote'],
    [/^```$/, 'codeBlock'],
  ]

  const inlineShortcuts: [RegExp, string][] = [
    [/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*$/, 'strong'],
    [/__([^_\s](?:[^_]*[^_\s])?)__$/, 'strong'],
    [/~~([^~\s](?:[^~]*[^~\s])?)~~$/, 's'],
    [/`([^`]+)`$/, 'code'],
    [/(?:^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*$/, 'em'],
    [/(?:^|[^_\w])_([^_\s](?:[^_]*[^_\s])?)_$/, 'em'],
  ]

  /** Selects `length` characters back from the caret, inside the caret's text node. */
  const selectBack = (sel: Selection, node: Node, end: number, length: number) => {
    const range = document.createRange()
    range.setStart(node, end - length)
    range.setEnd(node, end)
    sel.removeAllRanges()
    sel.addRange(range)
  }

  const onInput = (e: FormEvent<HTMLDivElement>) => {
    const native = e.nativeEvent as InputEvent
    const el = editorRef.current!
    const sel = document.getSelection()
    const node = sel?.anchorNode
    if (native.inputType === 'insertText' && sel && node?.nodeType === Node.TEXT_NODE && !closest(node, ['PRE'], el)) {
      const offset = sel.anchorOffset
      // The last character typed (a paste or IME can insert several at once).
      const typed = native.data?.slice(-1)
      const before = (node.textContent ?? '').slice(0, offset).replace(/ /g, ' ')

      // "# " and friends at the start of a paragraph turn it into that block.
      const block = topBlock(node, el)
      if (typed === ' ' && block && ['P', 'DIV'].includes(block.tagName) && node === block.firstChild) {
        const match = blockShortcuts.find(([re]) => re.test(before.slice(0, -1)))
        if (match) {
          // Swap the paragraph for the new block by hand: Chrome's list command nests a list inside
          // an empty paragraph, which breaks every block after it.
          const kind = match[1]
          const rest = Array.from(block.childNodes)
          node.textContent = (node.textContent ?? '').slice(offset)
          const list = kind === 'bulletList' ? 'ul' : kind === 'orderedList' ? 'ol' : null
          const next = document.createElement(list ?? blockTags[kind]!.toLowerCase())
          const target = list ? next.appendChild(document.createElement('li')) : next
          target.append(...rest)
          if (!target.textContent) target.innerHTML = '<br>'
          block.replaceWith(next)
          const r = document.createRange()
          r.setStart(target.firstChild?.nodeType === Node.TEXT_NODE ? target.firstChild : target, 0)
          sel.removeAllRanges()
          sel.addRange(r)
          changed()
          return
        }
      }

      // **bold**, *italic*, ~~strike~~ and `code` as you close them.
      if (typed && '*_~`'.includes(typed)) {
        for (const [re, tag] of inlineShortcuts) {
          const m = before.match(re)
          if (!m) continue
          const full = m[0].slice(m[0].length - m[1].length - (tag === 'em' || tag === 'code' ? 2 : 4))
          selectBack(sel, node, offset, full.length)
          // A zero-width space after the mark leaves the caret outside it, so the next letter is plain.
          exec('insertHTML', `<${tag}>${escapeHtml(m[1])}</${tag}>​`)
          changed()
          return
        }
      }
    }

    if (maxLength !== undefined && readDetails(el).characters > maxLength) {
      exec('undo')
      return
    }
    changed()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const mod = isMac ? e.metaKey : e.ctrlKey
    const key = e.key.toLowerCase()
    const el = editorRef.current!

    if (mod) {
      let command: RichTextCommand | null = null
      if (key === 'z') command = e.shiftKey ? 'redo' : 'undo'
      else if (key === 'y' && !isMac) command = 'redo'
      else if (key === 'b') command = e.shiftKey ? 'quote' : 'bold'
      else if (key === 'i') command = 'italic'
      else if (key === 'u') command = 'underline'
      else if (key === 'e') command = 'code'
      else if (key === 'k') command = 'link'
      else if (key === 'x' && e.shiftKey) command = 'strike'
      else if (e.altKey && ['1', '2', '3'].includes(e.code.slice(-1)) && e.code.startsWith('Digit')) command = `h${e.code.slice(-1)}` as RichTextCommand
      else if (e.altKey && e.code === 'KeyC') command = 'codeBlock'
      else if (e.shiftKey && e.code === 'Digit8') command = 'bulletList'
      else if (e.shiftKey && e.code === 'Digit7') command = 'orderedList'
      if (command) {
        e.preventDefault()
        if (command === 'link') {
          refresh()
          openLink(bubble ? 'bubble' : 'toolbar')
        } else run(command)
      }
      return
    }

    // In a code block, Enter adds a line; Enter on an empty last line leaves the block.
    if (e.key === 'Enter' && !e.shiftKey) {
      const sel = document.getSelection()!
      // Enter on an empty quote line leaves the quote, the way an empty list item leaves a list.
      const quote = closest(sel.anchorNode, ['BLOCKQUOTE'], el)
      if (quote && !(quote.textContent ?? '').replace(/​/g, '').trim()) {
        e.preventDefault()
        const p = document.createElement('p')
        p.innerHTML = '<br>'
        quote.replaceWith(p)
        const r = document.createRange()
        r.setStart(p, 0)
        sel.removeAllRanges()
        sel.addRange(r)
        changed()
        return
      }
      const pre = closest(sel.anchorNode, ['PRE'], el)
      if (!pre) return
      e.preventDefault()
      // Lines in a code block are plain newlines, never <br>, so the text says where each line ends.
      pre.querySelectorAll('br').forEach((br) => br.replaceWith('\n'))
      const text = pre.textContent ?? ''
      const rest = document.createRange()
      rest.selectNodeContents(pre)
      rest.setStart(sel.anchorNode!, sel.anchorOffset)
      const atEnd = rest.toString().replace(/\n$/, '') === ''
      // The caret's line is empty and last: leave the block.
      if (atEnd && text.replace(/\n$/, '').endsWith('\n')) {
        pre.textContent = text.replace(/\n+$/, '')
        const p = document.createElement('p')
        p.innerHTML = '<br>'
        pre.after(p)
        const r = document.createRange()
        r.setStart(p, 0)
        sel.removeAllRanges()
        sel.addRange(r)
        changed()
      } else {
        const range = sel.getRangeAt(0)
        range.deleteContents()
        // A newline at the very end of a pre doesn't show until it has a second one after it.
        const nl = document.createTextNode(atEnd && !text.endsWith('\n') ? '\n\n' : '\n')
        range.insertNode(nl)
        const r = document.createRange()
        r.setStart(nl, 1)
        sel.removeAllRanges()
        sel.addRange(r)
        changed()
      }
    }
  }

  // Paste as plain text: no foreign fonts, colors or scripts come in with it.
  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault()
    const text = e.clipboardData.getData('text/plain')
    if (text) exec('insertText', text)
  }

  /* Rendering */

  const isOn = (command: RichTextCommand) =>
    (active.marks as Set<string>).has(command) || active.block === command || (command === 'link' && link !== null)

  const isDisabled = (command: RichTextCommand) =>
    !editable || (command === 'undo' && !active.canUndo) || (command === 'redo' && !active.canRedo)

  const iconButton = (command: RichTextCommand, extra?: Record<string, unknown>, onPress = () => run(command)) => {
    const { label, keys } = labels[command]
    return (
      <Tooltip
        key={command}
        delay={600}
        content={
          <span className="flex items-center gap-2">
            {label}
            {keys && <span className="opacity-60">{keys}</span>}
          </span>
        }
      >
        <button
          type="button"
          aria-label={label}
          aria-pressed={command === 'undo' || command === 'redo' || command === 'clearFormatting' || command === 'clearContent' ? undefined : isOn(command)}
          disabled={isDisabled(command)}
          // Keep the text selection: the editor never loses focus to a toolbar press.
          onMouseDown={(e) => e.preventDefault()}
          onClick={onPress}
          className={cn(
            'grid size-8 shrink-0 cursor-pointer place-items-center rounded-full',
            'transition-[background-color,color,scale] duration-200 ease-cui-glide active:scale-[0.92] active:duration-100',
            'disabled:pointer-events-none disabled:opacity-40',
            isOn(command) ? 'bg-cui-fill-hover text-cui-fg' : 'text-cui-muted hover:bg-cui-fill hover:text-cui-fg',
          )}
          {...extra}
        >
          <Glyph paths={icons[command]} />
        </button>
      </Tooltip>
    )
  }

  const linkField = (
    <LinkField
      initial={link?.url ?? ''}
      editing={active.marks.has('link')}
      onApply={applyLink}
      onCancel={closeLink}
    />
  )

  const empty = details.characters === 0 && active.block === 'paragraph'
  const counter = `${details.characters} ${details.characters === 1 ? 'character' : 'characters'}, ${details.words} ${details.words === 1 ? 'word' : 'words'}`

  return (
    // Card radius 24 with 8px padding: the 32px round buttons and the 16px link field sit concentric inside it.
    <div
      ref={rootRef}
      className={cn(
        'relative flex w-full flex-col rounded-cui-card bg-cui-surface p-2 text-cui-fg',
        disabled && 'pointer-events-none opacity-50',
        className,
      )}
    >
      {toolbar && !readOnly && (
        <div
          role="toolbar"
          aria-label="Formatting"
          aria-controls={id}
          aria-disabled={disabled || undefined}
          onKeyDown={roving.onKeyDown}
          className="flex flex-wrap items-center gap-1"
        >
          {(() => {
            let i = 0
            return toolbar.map((t, n) =>
              t === '|' ? (
                <span key={`divider-${n}`} aria-hidden className="mx-1 h-4 w-px bg-cui-line-strong" />
              ) : (
                iconButton(t, roving.getItemProps(i++))
              ),
            )
          })()}
        </div>
      )}

      {link?.from === 'toolbar' && <div className="mt-2">{linkField}</div>}

      <div className="relative">
        {empty && (
          <div aria-hidden className="pointer-events-none absolute left-4 top-3 text-[14px] leading-[1.75] text-cui-muted">
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          id={id}
          role="textbox"
          aria-multiline
          aria-label={ariaLabel}
          aria-readonly={readOnly || undefined}
          aria-disabled={disabled || undefined}
          contentEditable={editable}
          suppressContentEditableWarning
          spellCheck
          onInput={onInput}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onFocus={refresh}
          className={cn('cui-rte-content min-h-32 overflow-y-auto px-4 py-3', contentClassName)}
        />
      </div>

      {(showCount || footer) && (
        <div className="flex items-center justify-between gap-4 px-4 pb-1 pt-2 text-[12px] text-cui-muted">
          <span className="min-w-0 truncate">{footer}</span>
          {showCount && (
            <span aria-live="polite" className={cn('shrink-0 tabular-nums', maxLength !== undefined && details.characters >= maxLength && 'text-cui-fg')}>
              {maxLength !== undefined ? `${details.characters} / ${maxLength}` : counter}
            </span>
          )}
        </div>
      )}

      {bubble && editable && (
        // A pill over the selection. Its 32px round buttons sit 4px in, so pill in pill.
        <div
          role="toolbar"
          aria-label="Selection"
          onMouseDown={(e) => e.target instanceof HTMLInputElement || e.preventDefault()}
          style={{ left: bubble.x, top: bubble.y }}
          className="absolute z-10 flex -translate-x-1/2 -translate-y-full animate-cui-fade-up items-center gap-1 rounded-full bg-cui-raised p-1 shadow-cui-pop ring-1 ring-cui-line"
        >
          {link?.from === 'bubble' ? (
            <div className="w-64">{linkField}</div>
          ) : (
            bubbleCommands.map((c) => iconButton(c, undefined, c === 'link' ? () => openLink('bubble') : undefined))
          )}
        </div>
      )}
    </div>
  )
}

/* ───────── Parts ───────── */

function Glyph({ paths }: { paths: string[] }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4">
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

/** The link address field: Enter applies, Escape cancels, an empty address removes the link. */
function LinkField({ initial, editing, onApply, onCancel }: { initial: string; editing: boolean; onApply: (url: string) => void; onCancel: () => void }) {
  const [url, setUrl] = useState(initial)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.focus(), [])

  const small = 'grid size-6 shrink-0 cursor-pointer place-items-center rounded-full text-cui-muted transition-colors hover:bg-cui-fill hover:text-cui-fg'
  return (
    // 32px tall pill; the 24px buttons sit 4px in.
    <div className="flex h-8 items-center gap-1 rounded-full bg-cui-fill pl-3 pr-1">
      <input
        ref={ref}
        type="url"
        value={url}
        aria-label="Link address"
        placeholder="Paste or type a link"
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            onApply(url)
          } else if (e.key === 'Escape') {
            e.preventDefault()
            onCancel()
          }
        }}
        className="min-w-0 flex-1 bg-transparent text-[12px] text-cui-fg outline-none placeholder:text-cui-muted"
      />
      <button type="button" aria-label="Apply link" className={small} onClick={() => onApply(url)}>
        <Glyph paths={icons.apply} />
      </button>
      <button type="button" aria-label={editing ? 'Remove link' : 'Cancel'} className={small} onClick={() => (editing ? onApply('') : onCancel())}>
        <Glyph paths={icons.unlink} />
      </button>
    </div>
  )
}
