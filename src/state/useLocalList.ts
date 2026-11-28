import { useEffect, useState } from 'react'

/** Mount under a key for the active profile. This data stays in the browser. */
export function useLocalList<T>(key: string, valid: (value: unknown) => value is T) {
  const [items, setItems] = useState<T[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      return Array.isArray(saved) ? saved.filter(valid) : []
    } catch {
      return []
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(items))
    } catch {
      // The current check still works if browser storage is unavailable.
    }
  }, [items, key])
  return [items, setItems] as const
}
