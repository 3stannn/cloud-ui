// Sticky nav with progressive blur, gliding hover pill, expanding-arrow CTA,
// and a frosted mobile sheet with staggered links. Needs tokens.css + brand.css.
// Site additions: `brand.mark` (an inline logo instead of an image), `current` on links,
// and an `actions` slot for icon buttons that sit before the hamburger.
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type FocusEvent, type ReactNode } from 'react'
import Icon from './Icon'

const EXT = { target: '_blank', rel: 'noopener noreferrer' }

export interface NavProps {
  brand: { name: string; logo?: string; mark?: ReactNode; href?: string }
  links: { label: string; href: string; current?: boolean }[]
  cta?: { label: string; href: string; external?: boolean }
  actions?: ReactNode
  /** Must match the 640px media query in brand.css. */
  mobileBreakpoint?: number
}

export default function Nav({ brand, links, cta, actions, mobileBreakpoint = 640 }: NavProps) {
  const [pill, setPill] = useState({ x: 0, w: 0, on: false, snap: true })
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLElement>(null)

  const hover = (e: MouseEvent<HTMLAnchorElement> | FocusEvent<HTMLAnchorElement>) => {
    const { offsetLeft: x, offsetWidth: w } = e.currentTarget
    // Glide between links; appear in place (no slide from the last spot) when first entering the group.
    setPill((p) => ({ x, w, on: true, snap: !p.on }))
  }
  const unhover = () => setPill((p) => ({ ...p, on: false }))

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: PointerEvent) => wrapRef.current && !wrapRef.current.contains(e.target as Node) && setOpen(false)
    const onResize = () => window.innerWidth > mobileBreakpoint && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('resize', onResize)
    }
  }, [open, mobileBreakpoint])

  return (
    <header className={`nav-wrap${open ? ' menu-open' : ''}`} ref={wrapRef}>
      {/* Stacked blur layers: content scrolling under the bar blurs more toward the top, with no hard edge. */}
      <div className="nav-blur" aria-hidden="true">
        <div />
        <div />
        <div />
        <div />
      </div>
      <nav className="container wide nav" aria-label="Main">
        <a href={brand.href ?? '#top'} className="brand font-bold">
          {brand.mark ?? (brand.logo && <img className="logo" src={brand.logo} alt="" width="32" height="32" />)}
          <span className="brand-name">{brand.name}</span>
        </a>
        <div className="nav-links">
          <div className="nav-group" onMouseLeave={unhover} onBlur={unhover}>
            <span
              className={`nav-pill${pill.on ? ' on' : ''}${pill.snap ? ' nav-pill-instant' : ''}`}
              style={{ transform: `translateX(${pill.x}px)`, width: pill.w }}
              aria-hidden="true"
            />
            {links.map(({ label, href, current }) => (
              <a key={href} href={href} aria-current={current ? 'page' : undefined} className={current ? 'font-bold' : undefined} onMouseEnter={hover} onFocus={hover}>
                {label}
              </a>
            ))}
          </div>
          {actions}
          {cta && (
            <a href={cta.href} {...(cta.external ? EXT : {})} className="btn btn-dark sm nav-cta font-bold">
              {cta.label}
              <span className="nav-cta-arrow" aria-hidden="true">
                <Icon name="arrow" size={12} />
              </span>
            </a>
          )}
          <button
            type="button"
            className="nav-toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            data-tooltip={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="nav-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </nav>
      <div className="container nav-menu-wrap">
        <div id="nav-menu" className="nav-menu" inert={!open}>
          {links.map(({ label, href, current }, i) => (
            <a
              key={href}
              href={href}
              aria-current={current ? 'page' : undefined}
              className="font-bold"
              style={{ '--i': i } as CSSProperties}
              onClick={() => setOpen(false)}
            >
              {label}
              <span aria-hidden="true">→</span>
            </a>
          ))}
        </div>
      </div>
    </header>
  )
}
