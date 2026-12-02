// First-screen hero: huge two-line headline, lede, up to two buttons and a small note. Text only, no image.
// Left-aligned Isle look: dark + quiet pair. Needs brand.css, Button.tsx and Icon.tsx.
import { isValidElement, type ReactElement, type ReactNode } from 'react'
import Button from './Button'
import DitherClouds from './DitherClouds'
import Icon, { type IconName } from './Icon'

export interface HeroAction {
  label: string
  href?: string
  icon?: IconName
  external?: boolean
  disabled?: boolean
}

export interface HeroProps {
  /** Two short lines; break with <br />. */
  title: ReactNode
  /** One or two sentences. */
  lede?: ReactNode
  /** An action for the default dark pill, or a ready-made button element. */
  primary?: HeroAction | ReactElement
  /** Quiet arrow link; an in-page jump (#id) gets the turning arrow. */
  secondary?: HeroAction
  note?: { text: string; icon?: IconName }
  /** Defaults to "top"; the nav brand link points here. */
  id?: string
  /** Dithered cloud bank behind the hero; the sky runs up under the nav. */
  clouds?: boolean
}

export default function Hero({ title, lede, primary, secondary, note, id = 'top', clouds }: HeroProps) {
  return (
    <section className={clouds ? 'hero hero-clouds' : 'hero'} id={id}>
      {clouds && <DitherClouds className="hero-sky" />}
      <div className="container">
        <h1 className="hero-title font-bold">{title}</h1>
        {lede && <p className="hero-lede">{lede}</p>}
        {(primary || secondary) && (
          <div className="btn-row hero-actions">
            {primary && (isValidElement(primary) ? primary : <HeroButton {...(primary as HeroAction)} />)}
            {secondary && <HeroButton variant="quiet" icon="arrow" turn={secondary.href?.startsWith('#')} {...secondary} />}
          </div>
        )}
        {note && (
          <p className="hero-note">
            {note.icon && <Icon name={note.icon} size={12} />} {note.text}
          </p>
        )}
      </div>
    </section>
  )
}

function HeroButton({ label, ...rest }: HeroAction & { variant?: 'dark' | 'quiet'; turn?: boolean }) {
  return <Button size="sm" {...rest}>{label}</Button>
}
