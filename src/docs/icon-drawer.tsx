// The drawer an icon opens on the Icons page: the icon large (press it to see its other state),
// how to use it, and its code as plain SVG or a React component, ready to copy.
import { useId, useState } from 'react'
import { SegmentedControl } from '@/components/segmented-control/segmented-control'
import { SoftIcon, softIconSvg, type SoftIconVariant } from '@/components/soft-icon/soft-icon'
import { playSquish } from '@/sounds/squish/squish'
import { Drawer } from './chrome'
import { Snippet } from './code-viewer'
import { Close } from './icons'

/** One state of an icon: its name, and what it draws in each look. */
export interface IconState {
  name: string
  paths: Record<SoftIconVariant, string[]>
}

export interface OpenIcon {
  from: IconState
  /** The state it turns into when pressed, if it has one. */
  to?: IconState
  /** How its parts find their partners as it morphs (see SoftIconShape). */
  match?: 'order' | 'nearest'
  /** Where it's from, said under its name and in the copied code: 'Lucide' or the hand-made set. */
  source: 'lucide' | 'set'
}

type Format = 'svg' | 'react'

/** 'Bell off' → 'bell-off'. */
const kebab = (name: string) => name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** 'bell-off' → 'BellOffIcon'; a leading digit gets a letter so it stays a valid name. */
const componentName = (slug: string) => `${slug.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase()).replace(/^\d/, (d) => `I${d}`)}Icon`

/** The SVG as a React component: attributes in camelCase (aria- ones stay), and props passed through. */
function toReact(svg: string, name: string, credit: string) {
  const jsx = svg
    .replace(/ (?!aria-|data-)([a-z]+)-([a-z]+)=/g, (_, a: string, b: string) => ` ${a}${b[0].toUpperCase()}${b.slice(1)}=`)
    .replace(/>\n/, ' {...props}>\n')
    .split('\n')
    .map((line) => `    ${line}`)
    .join('\n')
  return `import type { SVGProps } from 'react'

${credit ? `// ${credit}\n` : ''}export function ${name}(props: SVGProps<SVGSVGElement>) {
  return (
${jsx}
  )
}`
}

const STEPS: Record<Format, { title: string; text: (name: string) => string }[]> = {
  svg: [
    { title: 'Copy it', text: () => 'Press Copy on the code below. It’s plain SVG: no package, no font, nothing to install.' },
    { title: 'Paste it', text: () => 'Drop it into your HTML, or straight onto a Figma or Framer canvas, where it lands as shapes you can edit.' },
    { title: 'Size and color it', text: () => 'It’s 24 by 24 and draws in currentColor: change its width and height, and it takes the color of the text around it.' },
  ],
  react: [
    { title: 'Copy it', text: () => 'Press Copy on the code below. It’s a React component with the drawing inline, so there’s nothing to install.' },
    { title: 'Save it', text: (name) => `Put it in its own file, like ${name}.tsx, and render <${name} /> wherever you need it.` },
    { title: 'Size and color it', text: () => 'Pass width and height, or a className. It draws in currentColor, so it takes the color of the text around it.' },
  ],
}

export function IconDrawer({
  icon,
  onClose,
  variant,
  onVariantChange,
}: {
  /** The icon to show; null closes the drawer. */
  icon: OpenIcon | null
  onClose: () => void
  variant: SoftIconVariant
  onVariantChange: (variant: SoftIconVariant) => void
}) {
  const titleId = useId()
  // The last icon stays drawn while the drawer slides away; a new one starts unpressed.
  const [shown, setShown] = useState(icon)
  const [pressed, setPressed] = useState(false)
  const [format, setFormat] = useState<Format>('svg')
  if (icon && icon !== shown) {
    setShown(icon)
    setPressed(false)
  }

  if (!shown) return <Drawer open={false} onOpenChange={onClose} label={titleId} />

  const { from, to, match, source } = shown
  // The code follows the preview: press it into its other state, and that's the state you copy.
  const current = pressed && to ? to : from
  const other = pressed ? from : to
  const slug = kebab(current.name)
  const name = componentName(slug)
  const credit = source === 'lucide' ? `${current.name}, from Lucide (lucide.dev, ISC license)` : ''
  const svg = softIconSvg(current.paths[variant], { variant, id: `soft-${slug}` })
  const code = format === 'svg' ? `${credit ? `<!-- ${credit} -->\n` : ''}${svg}` : toReact(svg, name, credit)

  return (
    <Drawer open={!!icon} onOpenChange={(open) => !open && onClose()} label={titleId}>
      <div className="flex items-start gap-2 p-2">
        <div className="min-w-0 flex-1 px-2 pt-1">
          <h2 id={titleId} className="text-[16px] font-medium leading-6">
            {current.name}
          </h2>
          <p className="text-[12px] text-muted">{source === 'lucide' ? (variant === 'soft' ? 'Lucide, made soft' : 'Lucide') : 'Soft Icons, drawn by hand'}</p>
        </div>
        {/* 16px in from the panel's corner, so its radius is 24 − 16. */}
        <button
          type="button"
          aria-label="Close"
          data-tooltip="Close"
          onClick={(e) => {
            playSquish({ bend: -3, pitch: -2 }, e.currentTarget)
            onClose()
          }}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-[background-color,color,scale] duration-300 ease-spring hover:bg-fill hover:text-fg active:scale-90 active:duration-100"
        >
          <Close size={12} />
        </button>
      </div>

      <div className="relative grid h-48 shrink-0 place-items-center rounded-2xl bg-surface">
        <SoftIcon
          icon={{ from: from.paths[variant], to: (to ?? from).paths[variant], match }}
          variant={variant}
          pressed={pressed}
          onPressedChange={setPressed}
          aria-label={from.name}
          className="size-24 [&>svg]:size-16"
        />
        <p className="absolute inset-x-0 bottom-3 text-center text-[12px] text-muted">
          {other ? `Press it to see ${other.name.toLowerCase()}` : 'Press it for a squish'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 px-2 pt-4">
        <SegmentedControl
          label="Icon style"
          options={[
            { value: 'soft', label: 'Soft' },
            { value: 'line', label: 'Line' },
          ]}
          value={variant}
          onValueChange={onVariantChange}
        />
        <SegmentedControl
          label="Code format"
          options={[
            { value: 'svg', label: 'SVG' },
            { value: 'react', label: 'React' },
          ]}
          value={format}
          onValueChange={setFormat}
        />
      </div>

      <section className="px-2 pt-6">
        <h3 className="text-[14px] font-medium">How to use it</h3>
        <ol className="mt-3 grid gap-3">
          {STEPS[format].map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-soft text-[12px] font-medium">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-medium leading-6">{step.title}</p>
                <p className="text-[12px] text-muted text-pretty">{step.text(name)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <Snippet code={code} className="mt-6 shrink-0 bg-surface" />
    </Drawer>
  )
}
