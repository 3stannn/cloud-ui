import { useCallback, useEffect, useState } from 'react'

/**
 * Open/closed state with stable handlers. Closes on Escape by default.
 *
 *   const menu = useDisclosure()
 *   <button aria-expanded={menu.open} onClick={menu.onToggle}>Menu</button>
 */
export function useDisclosure(initial = false, { closeOnEscape = true } = {}) {
  const [open, setOpen] = useState(initial)
  const onOpen = useCallback(() => setOpen(true), [])
  const onClose = useCallback(() => setOpen(false), [])
  const onToggle = useCallback(() => setOpen((o) => !o), [])

  useEffect(() => {
    if (!open || !closeOnEscape) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, closeOnEscape])

  return { open, setOpen, onOpen, onClose, onToggle }
}
