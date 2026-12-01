import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * useState that persists as JSON in localStorage and stays in sync across tabs.
 * Falls back to plain state when storage is blocked.
 *
 *   const [view, setView] = useLocalStorage<'grid' | 'list'>('view', 'grid')
 */
export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw === null ? initialValue : (JSON.parse(raw) as T)
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* ignore */
    }
  }, [key, value])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key || e.newValue === null) return
      try {
        setValue(JSON.parse(e.newValue) as T)
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])

  const initialRef = useRef(initialValue)
  const remove = useCallback(() => {
    try {
      localStorage.removeItem(key)
    } catch {
      /* ignore */
    }
    setValue(initialRef.current)
  }, [key])

  return [value, setValue, remove] as const
}
