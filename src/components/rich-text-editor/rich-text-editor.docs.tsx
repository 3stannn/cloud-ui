// Docs for Rich Text Editor: the live demo and its entry on the Components page. Not part of what gets copied.
import type { ComponentEntry, OptionValues } from '@/docs/entries'
import { RichTextEditor } from './rich-text-editor'

const sample = `<h2>Weekend in the hills</h2>
<p>Leave <strong>Friday at 6 pm</strong>, after the rain clears. The cabin keys are in the <em>blue tin</em> under the porch step, and the <s>old</s> new gate code is <code>4821</code>.</p>
<h3>Pack list</h3>
<ol><li>Two warm layers and a rain shell</li><li>Headlamp, spare batteries, the paper map</li><li>Coffee for three mornings</li></ol>
<blockquote>Fog sits in the valley until about ten, so the first walk can wait for breakfast.</blockquote>
<p>Trail notes live on the <a href="https://cloudui-ten.vercel.app/">shared page</a>. Highlight any line to mark it up.</p>`.replace(/\n/g, '')

function RichTextEditorDemo({ options }: { options: OptionValues }) {
  return (
    <RichTextEditor
      // Remount on a mode change so read only and disabled start from the sample again.
      key={options.mode}
      aria-label="Notes"
      defaultValue={sample}
      readOnly={options.mode === 'readOnly'}
      disabled={options.mode === 'disabled'}
      bubbleMenu={options.bubble === 'on'}
      showCount={options.count === 'show'}
      footer={options.count === 'show' ? 'Saved as HTML' : undefined}
      className="max-w-160"
    />
  )
}

/** The card on the Components page: the editor at full size, cropped by the card's bottom edge. */
function RichTextEditorThumb() {
  return (
    <div className="h-32 w-128">
      <RichTextEditor aria-label="Notes" defaultValue={sample} />
    </div>
  )
}

const richTextEditor: ComponentEntry = {
  id: 'rich-text-editor',
  name: 'Rich Text Editor',
  category: 'Forms',
  file: 'components/rich-text-editor/rich-text-editor.tsx',
  description:
    'Write with headings, lists, quotes, code and links from a toolbar, a menu over selected text, keyboard shortcuts or markdown as you type. Shows a character and word count, and gives back HTML.',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      default: 'editable',
      choices: [
        { value: 'editable', label: 'Editable' },
        { value: 'readOnly', label: 'Read only' },
        { value: 'disabled', label: 'Disabled' },
      ],
    },
    {
      id: 'bubble',
      label: 'Selection menu',
      default: 'on',
      choices: [
        { value: 'on', label: 'On' },
        { value: 'off', label: 'Off' },
      ],
    },
    {
      id: 'count',
      label: 'Count',
      default: 'show',
      choices: [
        { value: 'show', label: 'Show' },
        { value: 'hide', label: 'Hide' },
      ],
    },
  ],
  Demo: RichTextEditorDemo,
  Thumb: RichTextEditorThumb,
  usage: (values) => {
    const props = [
      values.mode === 'readOnly' && 'readOnly',
      values.mode === 'disabled' && 'disabled',
      values.bubble === 'off' && 'bubbleMenu={false}',
      values.count === 'show' && 'showCount',
    ]
      .filter(Boolean)
      .map((p) => `\n  ${p}`)
      .join('')
    return `import { useState } from 'react'
import { RichTextEditor } from '@/components/rich-text-editor/rich-text-editor'

const [html, setHtml] = useState('<p>Hello</p>')

<RichTextEditor
  aria-label="Notes"
  value={html}
  onValueChange={(next) => setHtml(next)}${props}
/>`
  },
}

export default richTextEditor
