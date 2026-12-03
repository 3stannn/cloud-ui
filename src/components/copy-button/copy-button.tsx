import type { ReactNode } from 'react'
import { Button, type ButtonProps } from '@/components/button/button'
import { CloudGlyph, cloudIcons, type CloudIconShape } from '@/components/cloud-icon/cloud-icon'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { cn } from '@/lib/cn'
import { playSquish } from '@/sounds/squish/squish'

// Lucide "copy", folding into the Cloud Icon check.
const COPY = ['M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z', 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2']
const COPIED: CloudIconShape = { from: COPY, to: cloudIcons.add.to, match: 'nearest' }

// With a label: Button's own sizes. Icon only: a square the same height, or a circle as a pill.
const sizes = {
  sm: { icon: 'size-3', square: 'size-6 px-0' },
  md: { icon: 'size-3', square: 'size-8 px-0' },
  lg: { icon: 'size-4', square: 'size-12 px-0' },
} as const

export interface CopyButtonProps extends Omit<ButtonProps, 'children' | 'onCopy'> {
  /** What gets copied. */
  text: string
  /** The label, e.g. "Copy". Leave it out for an icon-only button, and pass aria-label. */
  children?: ReactNode
  /** Shown in place of the label for a moment after copying. Default "Copied". */
  copiedLabel?: ReactNode
  /** How long it stays copied, in ms. Default 1600. */
  resetAfter?: number
  /** Called after the text is on the clipboard. */
  onCopy?: (text: string) => void
  /** Plays the Squish sound as the copy icon folds into a check. Default true; pass false to keep it silent. */
  sound?: boolean
}

/**
 * A button that copies text. Its copy icon folds into a check on a spring, with a squish you can hear,
 * and the label reads "Copied" until it settles back.
 */
export function CopyButton({
  text,
  children,
  copiedLabel = 'Copied',
  resetAfter,
  onCopy,
  sound = true,
  variant = 'soft',
  size = 'md',
  className,
  onClick,
  ...props
}: CopyButtonProps) {
  const { copied, copy } = useCopyToClipboard(resetAfter)
  const s = sizes[size]
  const iconOnly = children == null

  return (
    <Button
      variant={variant}
      size={size}
      data-copied={copied || undefined}
      onClick={async (e) => {
        onClick?.(e)
        if (e.defaultPrevented) return
        const button = e.currentTarget
        const wasCopied = copied
        if (!(await copy(text))) return
        // Only the fold into the check squishes; copying again while it shows the check stays quiet.
        if (sound && !wasCopied) playSquish(undefined, button)
        onCopy?.(text)
      }}
      className={cn(iconOnly && s.square, className)}
      {...props}
    >
      <CloudGlyph icon={COPIED} on={copied} className={s.icon} />
      {iconOnly ? (
        <span className="sr-only" aria-live="polite">
          {copied ? copiedLabel : ''}
        </span>
      ) : (
        <span aria-live="polite">{copied ? copiedLabel : children}</span>
      )}
    </Button>
  )
}
