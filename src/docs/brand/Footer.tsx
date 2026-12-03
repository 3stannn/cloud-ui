// Dark closing band: an optional centered call to action, then link columns and an aside
// (e.g. copyright) in one row. Everything but the columns is optional.
// Needs tokens.css + brand.css and Icon.tsx.
import type { ReactNode } from 'react'
import Icon, { isArrow, type IconName } from './Icon'

const EXT = { target: '_blank', rel: 'noopener noreferrer' }
const ext = (link: { external?: boolean }) => (link.external ? EXT : {})

interface FooterLink {
  label: string
  href: string
  external?: boolean
}

export interface FooterProps {
  cta?: {
    /** Small line above the title. */
    eyebrow?: string
    /** Short, ends with a period. */
    title: ReactNode
    body?: string
    primary?: FooterLink & { icon?: IconName }
    secondary?: FooterLink
  }
  brand?: { name: string; logo?: string; mark?: ReactNode; tagline?: string; href?: string }
  /** Two to four columns of 1–4 links. */
  columns: { title: string; links: FooterLink[] }[]
  /** Sits above the copyright on the right. */
  aside?: ReactNode
  copyright?: string
  /** Giant edge-to-edge word that closes the band, cropped by the bottom edge. Decorative. */
  wordmark?: string
}

export default function Footer({ cta, brand, columns, aside, copyright, wordmark }: FooterProps) {
  const year = new Date().getFullYear()
  const hasActions = cta && (cta.primary || cta.secondary)
  return (
    <footer className="site-footer">
      <div className="container wide">
        {cta && (
          <section className="footer-cta" aria-labelledby="footer-cta-title">
            {cta.eyebrow && <p className="footer-eyebrow">{cta.eyebrow}</p>}
            <h2 id="footer-cta-title" className="font-extrabold">{cta.title}</h2>
            {cta.body && <p className="footer-cta-body">{cta.body}</p>}
            {hasActions && (
              <div className="footer-cta-actions">
                {cta.primary && (
                  <a href={cta.primary.href} {...ext(cta.primary)} className="footer-cta-button font-bold">
                    {cta.primary.icon && !isArrow(cta.primary.icon) && <Icon name={cta.primary.icon} size={16} />}
                    {cta.primary.label}
                    {cta.primary.icon && isArrow(cta.primary.icon) && <Icon name={cta.primary.icon} size={16} />}
                  </a>
                )}
                {cta.secondary && (
                  <a href={cta.secondary.href} {...ext(cta.secondary)} className="text-action font-bold">
                    {cta.secondary.label} <Icon name="arrowUpRight" size={16} />
                  </a>
                )}
              </div>
            )}
          </section>
        )}

        <div className="footer-main">
          {brand && (
            <div className="footer-brand">
              <a href={brand.href ?? '#top'} className="footer-logo font-bold">
                {brand.mark ?? (brand.logo && <img src={brand.logo} alt="" width="32" height="32" />)}
                {brand.name}
              </a>
              {brand.tagline && <p>{brand.tagline}</p>}
            </div>
          )}
          <nav className="footer-nav" aria-label="Footer">
            {columns.map((col) => (
              <div key={col.title}>
                <h2>{col.title}</h2>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.href + l.label}>
                      <a href={l.href} {...ext(l)} className="font-bold">
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="footer-aside">
            {aside}
            <small className="footer-copy">{copyright ?? `© ${year}${brand ? ` ${brand.name}` : ''}`}</small>
          </div>
        </div>
      </div>
      {wordmark && (
        <div className="footer-wordmark" aria-hidden="true">
          <div className="container wide">
            <span>{wordmark}</span>
          </div>
        </div>
      )}
    </footer>
  )
}
