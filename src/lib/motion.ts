// One-shot micro-interactions run with the Web Animations API, so they can replay
// on the same element without remounting it. Both respect reduced motion.

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Quick squeeze-and-spring, for confirming a pick. */
export function pop(el: Element | null | undefined, scale = 0.96, duration = 380) {
  if (!el || prefersReducedMotion()) return
  el.animate([{ transform: `scale(${scale})` }, { transform: 'scale(1)' }], {
    duration,
    easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  })
}

/** Horizontal shake, for rejecting input. */
export function shake(el: Element | null | undefined) {
  if (!el || prefersReducedMotion()) return
  el.animate(
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-5px)' },
      { transform: 'translateX(4px)' },
      { transform: 'translateX(-3px)' },
      { transform: 'translateX(2px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 380, easing: 'cubic-bezier(0.36, 0.07, 0.19, 0.97)' },
  )
}
