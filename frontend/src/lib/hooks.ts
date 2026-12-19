import { useCallback, useEffect, useState } from 'react'
import { ApiError } from './api'
import { useLanguage } from '../context/LanguageContext'
import type { Tri } from './format'

export interface ApiState<T> { data: T | null; error: ApiError | null; loading: boolean; reload: () => void }

/** Runs `fn` on mount and whenever `deps` change; ignores stale responses. */
export function useApi<T>(fn: () => Promise<T>, deps: unknown[]): ApiState<T> {
  const [state, setState] = useState<{ data: T | null; error: ApiError | null; loading: boolean }>({ data: null, error: null, loading: true })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true, error: null }))
    fn()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((e) => alive && setState({ data: null, error: e instanceof ApiError ? e : new ApiError(0, 'UNKNOWN', String(e)), loading: false }))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { ...state, reload }
}

/** Translation helper for strings that do not exist in src/i18n.ts. */
export function useT() {
  const { language } = useLanguage()
  return (s: Tri) => s[language]
}
