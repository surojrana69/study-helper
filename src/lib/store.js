import { useCallback, useEffect, useState } from 'react'

// localStorage can be unavailable (private mode, some embeds) — never let that crash the app.
const read = (key, fallback) => {
  try {
    const v = localStorage.getItem(key)
    return v == null ? fallback : JSON.parse(v)
  } catch { return fallback }
}
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* ignore */ }
}

/** useState that survives reloads. Changing `key` loads that key's value. */
export function useStored(key, fallback) {
  const [state, setState] = useState(() => ({ key, value: read(key, fallback) }))
  const value = state.key === key ? state.value : read(key, fallback)
  useEffect(() => {
    if (state.key !== key) setState({ key, value: read(key, fallback) })
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = useCallback((next) => {
    setState((prev) => {
      const current = prev.key === key ? prev.value : read(key, fallback)
      const v = typeof next === 'function' ? next(current) : next
      write(key, v)
      return { key, value: v }
    })
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return [value, set]
}
