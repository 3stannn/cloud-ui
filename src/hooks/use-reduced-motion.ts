import { useMediaQuery } from '@/hooks/use-media-query'

/** True when the user asked the OS for less motion. Skip or shorten animations when it is. */
export function useReducedMotion() {
  return useMediaQuery('(prefers-reduced-motion: reduce)')
}
