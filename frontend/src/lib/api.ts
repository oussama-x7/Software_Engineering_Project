import type { Page, SessionPayload } from './api-types'

/**
 * Base URL of the API. In development Vite proxies `/api` to the backend (see vite.config.ts), which keeps the
 * refresh cookie same-origin. In production set VITE_API_URL (e.g. https://api.hirina.dz/api) at build time.
 */
const BASE = ((import.meta.env?.VITE_API_URL as string | undefined) ?? '/api').replace(/\/$/, '')

export interface FieldIssue { field: string; message: string }
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: FieldIssue[], public requestId?: string) {
    super(message)
    this.name = 'ApiError'
  }
}

let accessToken: string | null = null
let activeCompanyId: string | null = null
let sessionLost: (() => void) | null = null

export const setAccessToken = (t: string | null) => { accessToken = t }
export const getAccessToken = () => accessToken
export const setActiveCompanyId = (id: string | null) => { activeCompanyId = id }
export const onSessionLost = (fn: (() => void) | null) => { sessionLost = fn }

let inflight: Promise<SessionPayload | null> | null = null
/** Exchanges the HttpOnly refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshSession(): Promise<SessionPayload | null> {
  if (!inflight) {
    inflight = (async () => {
      try {
        const res = await fetch(`${BASE}/auth/refresh`, { method: 'POST', credentials: 'include' })
        if (!res.ok) return null
        const body = await res.json()
        accessToken = body.data.accessToken
        return body.data as SessionPayload
      } catch {
        return null
      }
    })().finally(() => { inflight = null })
  }
  return inflight
}

interface Opts {
  method?: string
  body?: unknown
  query?: Record<string, unknown>
  form?: FormData
  auth?: boolean
}

const qs = (q?: Record<string, unknown>) => {
  if (!q) return ''
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v))
  const s = p.toString()
  return s ? `?${s}` : ''
}
const parse = (text: string) => { try { return JSON.parse(text) } catch { return undefined } }

async function send(path: string, o: Opts, canRetry = true): Promise<any> {
  const headers: Record<string, string> = {}
  if (o.form === undefined && o.body !== undefined) headers['Content-Type'] = 'application/json'
  if (accessToken && o.auth !== false) headers.Authorization = `Bearer ${accessToken}`
  if (activeCompanyId) headers['X-Company-Id'] = activeCompanyId

  let res: Response
  try {
    res = await fetch(BASE + path + qs(o.query), {
      method: o.method ?? 'GET', headers, credentials: 'include',
      body: o.form ?? (o.body !== undefined ? JSON.stringify(o.body) : undefined),
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server')
  }
  const text = res.status === 204 ? '' : await res.text()
  const json = text ? parse(text) : undefined
  if (res.ok) return json

  const err = json?.error
  if (res.status === 401 && canRetry && o.auth !== false && !path.startsWith('/auth/') && ['INVALID_TOKEN', 'UNAUTHENTICATED'].includes(err?.code)) {
    if (await refreshSession()) return send(path, o, false)
    accessToken = null
    sessionLost?.()
  }
  throw new ApiError(res.status, err?.code ?? 'HTTP_ERROR', err?.message ?? res.statusText, err?.details, err?.requestId)
}

/** Returns the unwrapped `data` of a successful response. */
export const api = async <T = void>(path: string, o: Opts = {}): Promise<T> => (await send(path, o))?.data as T
/** For paginated endpoints: returns `{ items, meta }`. */
export const apiPage = async <T>(path: string, o: Opts = {}): Promise<Page<T>> => {
  const json = await send(path, o)
  return { items: json.data as T[], meta: json.meta }
}
