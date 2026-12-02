// Pill button. Renders an <a> when given href, otherwise a <button>. Needs brand.css + Icon.tsx.
//   variant: 'dark' (primary, ink fill) | 'quiet' (text-only, soft-gray hover)
//   size:    'md' (48px) | 'sm' (32px)
//   block:   full-width
//   icon:    arrows go RIGHT of the label, every other icon goes LEFT.
//   turn:    with icon="arrow", the arrow rotates to point down on hover — for in-page jumps
//   external: opens in a new tab safely
import type { ComponentProps, ReactNode } from 'react'
import Icon, { isArrow, type IconName } from './Icon'

const EXT = { target: '_blank', rel: 'noopener noreferrer' }

export interface ButtonProps {
  href?: string
  variant?: 'dark' | 'quiet'
  size?: 'md' | 'sm'
  block?: boolean
  icon?: IconName
  turn?: boolean
  external?: boolean
  className?: string
  children?: ReactNode
}

type Rest = Omit<ComponentProps<'a'> & ComponentProps<'button'>, keyof ButtonProps | 'ref'>

export default function Button({
  href,
  variant = 'dark',
  size = 'md',
  block = false,
  icon,
  turn = false,
  external = false,
  className = '',
  children,
  ...rest
}: ButtonProps & Rest) {
  const cls = ['btn font-bold', `btn-${variant}`, size === 'sm' && 'sm', block && 'block', turn && 'btn-turn', className].filter(Boolean).join(' ')
  const iconEl = icon && <Icon name={icon} size={size === 'sm' ? 12 : 16} />
  const arrow = isArrow(icon)
  const content = (
    <>
      {!arrow && iconEl}
      {children}
      {arrow && iconEl}
    </>
  )
  if (href) {
    return (
      <a href={href} className={cls} {...(external ? EXT : {})} {...(rest as ComponentProps<'a'>)}>
        {content}
      </a>
    )
  }
  return (
    <button type="button" className={cls} {...(rest as ComponentProps<'button'>)}>
      {content}
    </button>
  )
}
