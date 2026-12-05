import { useMemo, type ReactNode } from 'react'
import { CopyButton } from '@/components/copy-button/copy-button'
import { Modal, type ModalProps } from '@/components/modal/modal'
import { cn } from '@/lib/cn'
import { encodeQr, type QrLevel } from './qr'

export type { QrLevel } from './qr'

export interface QrModalProps extends Pick<ModalProps, 'open' | 'onOpenChange' | 'description' | 'footer' | 'dismissable' | 'className'> {
  /** What the code holds: usually a link. */
  value: string
  /** Default "Scan to open". */
  title?: ReactNode
  /** Error correction: L, M, Q or H. Higher survives more damage but packs more modules. Default M. */
  level?: QrLevel
  /** The row under the code with the value and a copy button. Default true. */
  copyable?: boolean
  /** What the row shows in place of the value, e.g. a shorter "cloudui.dev/invite". */
  label?: ReactNode
  /** The copy button's name for screen readers. Default "Copy link". */
  copyLabel?: string
}

/**
 * A Modal holding a QR code for a link, with the link underneath and a button that copies it.
 * The code is drawn as SVG, dark on a white tile in every theme so any camera can read it,
 * with rounded finder eyes. Tile radius 16 with 16px quiet zone; the copy row is radius 12
 * with 4px padding around an 8px button, so every corner stays concentric.
 */
export function QrModal({
  value,
  title = 'Scan to open',
  level = 'M',
  copyable = true,
  label,
  copyLabel = 'Copy link',
  ...modal
}: QrModalProps) {
  return (
    <Modal size="sm" title={title} {...modal}>
      <div className="grid justify-items-center gap-4">
        <div className="rounded-2xl bg-white p-4 text-[#0b0b0f] ring-1 ring-cui-line">
          <QrCode value={value} level={level} className="size-48" />
        </div>

        {copyable && (
          <div className="flex w-full min-w-0 items-center gap-2 rounded-xl bg-cui-soft p-1 pl-3">
            <span className="min-w-0 flex-1 truncate text-[14px] text-cui-fg-2" title={value}>
              {label ?? value}
            </span>
            <CopyButton text={value} aria-label={copyLabel} />
          </div>
        )}
      </div>
    </Modal>
  )
}

function QrCode({ value, level, className }: { value: string; level: QrLevel; className?: string }) {
  const { size, path } = useMemo(() => {
    const grid = encodeQr(value, level)
    const size = grid.length
    // Finder patterns are drawn on their own as rounded eyes, so leave their 7×7 corners out here.
    const inFinder = (x: number, y: number) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7)
    let path = ''
    grid.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark && !inFinder(x, y)) path += `M${x} ${y}h1v1h-1z`
      }),
    )
    return { size, path }
  }, [value, level])

  const eyes = [
    [0, 0],
    [size - 7, 0],
    [0, size - 7],
  ]

  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`QR code for ${value}`} className={cn('block', className)}>
      <path d={path} fill="currentColor" shapeRendering="crispEdges" />
      {eyes.map(([x, y]) => (
        <g key={`${x}-${y}`} fill="currentColor">
          {/* Ring: the 7×7 square minus the 5×5 inside it, rounded concentric (2 − 1 = 1). */}
          <path
            fillRule="evenodd"
            d={`${roundedRect(x, y, 7, 2)}${roundedRect(x + 1, y + 1, 5, 1)}`}
          />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.75} />
        </g>
      ))}
    </svg>
  )
}

/** A square path with rounded corners, as one closed subpath. */
function roundedRect(x: number, y: number, s: number, r: number) {
  return `M${x + r} ${y}h${s - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${s - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(s - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(s - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`
}
