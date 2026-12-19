import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/**
 * Integration test: the real Express app talking to a tiny stub of Supabase (Auth + PostgREST).
 * It verifies routing, auth, tenancy, validation, error envelopes and response mapping.
 */
const USER = { id: '11111111-1111-4111-8111-111111111111', email: 'nadia@example.dz', email_confirmed_at: '2025-01-01T00:00:00Z', aud: 'authenticated', role: 'authenticated' }
const calls: string[] = []
let stub: http.Server
let api: http.Server
let base = ''

const WILAYAS = [
  { id: 16, code: '16', name_ar: 'الجزائر', name_fr: 'Alger', name_en: 'Algiers', is_active: true },
  { id: 31, code: '31', name_ar: 'وهران', name_fr: 'Oran', name_en: 'Oran', is_active: true },
]

beforeAll(async () => {
  stub = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://x')
    calls.push(`${req.method} ${url.pathname}`)
    const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => {
      res.writeHead(status, { 'content-type': 'application/json', ...headers })
      res.end(JSON.stringify(body))
    }
    if (url.pathname === '/auth/v1/user') {
      return req.headers.authorization === 'Bearer good-token' ? json(USER) : json({ code: 401, error_code: 'bad_jwt', msg: 'invalid' }, 401)
    }
    if (url.pathname === '/rest/v1/wilayas') return json(WILAYAS)
    if (url.pathname === '/rest/v1/platform_admins') return json([])
    if (url.pathname === '/rest/v1/company_members') return json([])
    if (req.method === 'POST') return json([], 201)
    if (url.pathname === '/rest/v1/applications') return json([], 200, { 'content-range': '*/0' })
    return json([])
  })
  await new Promise<void>((r) => stub.listen(0, '127.0.0.1', r))
  const port = (stub.address() as AddressInfo).port

  Object.assign(process.env, {
    NODE_ENV: 'test', SUPABASE_URL: `http://127.0.0.1:${port}`, SUPABASE_ANON_KEY: 'anon-key-anon-key', SUPABASE_SERVICE_ROLE_KEY: 'service-key-service-key',
    FRONTEND_URL: 'http://localhost:5173', CORS_ALLOWED_ORIGINS: 'http://localhost:5173', ENABLE_JOB_EXPIRY_WORKER: 'false', RATE_LIMIT_MAX_REQUESTS: '1000',
  })
  const { createApp } = await import('../src/app')
  api = createApp().listen(0, '127.0.0.1')
  await new Promise<void>((r) => api.once('listening', r))
  base = `http://127.0.0.1:${(api.address() as AddressInfo).port}`
})
afterAll(() => { stub?.close(); api?.close() })

const get = (path: string, headers: Record<string, string> = {}) => fetch(base + path, { headers })
const send = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  fetch(base + path, { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })
const auth = { authorization: 'Bearer good-token' }

describe('platform basics', () => {
  it('health check responds and echoes a request id', async () => {
    const r = await get('/health/live')
    expect(r.status).toBe(200)
    expect(r.headers.get('x-request-id')).toBeTruthy()
  })
  it('unknown routes use the error envelope', async () => {
    const r = await get('/api/nope')
    expect(r.status).toBe(404)
    expect((await r.json()).error.code).toBe('NOT_FOUND')
  })
  it('malformed JSON is a 400, not a 500', async () => {
    const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{oops' })
    expect(r.status).toBe(400)
    expect((await r.json()).error.code).toBe('INVALID_JSON')
  })
  it('CORS only allows listed origins', async () => {
    expect((await get('/health/live', { origin: 'http://localhost:5173' })).headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
    expect((await get('/health/live', { origin: 'https://evil.example' })).headers.get('access-control-allow-origin')).toBeNull()
  })
})

describe('reference data', () => {
  it('returns localized wilayas', async () => {
    const r = await get('/api/reference/wilayas?lang=ar')
    const { data } = await r.json()
    expect(r.status).toBe(200)
    expect(data[0]).toMatchObject({ id: 16, code: '16', name: 'الجزائر', names: { fr: 'Alger', en: 'Algiers' } })
  })
  it('falls back to French on an unknown language', async () => {
    const { data } = await (await get('/api/reference/wilayas?lang=xx')).json()
    expect(data[1].name).toBe('Oran')
  })
})

describe('validation', () => {
  it('rejects a weak registration with field-level details', async () => {
    const r = await send('POST', '/api/auth/register', { email: 'not-an-email', password: 'short', firstName: '', lastName: 'B' })
    const body = await r.json()
    expect(r.status).toBe(422)
    expect(body.error.code).toBe('VALIDATION_ERROR')
    expect([...new Set(body.error.details.map((d: any) => d.field))].sort()).toEqual(['email', 'firstName', 'password'])
  })
  it('rejects an invalid phone number', async () => {
    const r = await send('POST', '/api/auth/register', { email: 'a@b.dz', password: 'Passw0rdOK', firstName: 'A', lastName: 'B', phone: '12' })
    expect(r.status).toBe(422)
  })
  it('rejects a non-uuid job id before touching the database', async () => {
    const before = calls.length
    const r = await get('/api/jobs/not-a-uuid')
    expect(r.status).toBe(422)
    expect(calls.length).toBe(before)
  })
  it('caps pagination limits', async () => {
    expect((await get('/api/jobs?limit=1000')).status).toBe(422)
  })
})

describe('authentication & authorization', () => {
  it('requires a token', async () => {
    const r = await get('/api/candidate/profile')
    expect(r.status).toBe(401)
    expect((await r.json()).error.code).toBe('UNAUTHENTICATED')
  })
  it('rejects an invalid token', async () => {
    const r = await get('/api/candidate/profile', { authorization: 'Bearer bad' })
    expect(r.status).toBe(401)
    expect((await r.json()).error.code).toBe('INVALID_TOKEN')
  })
  it('non-admins cannot reach the admin API', async () => {
    const r = await get('/api/admin/overview', auth)
    expect(r.status).toBe(403)
    expect((await r.json()).error.code).toBe('ADMIN_ONLY')
  })
  it('a user without a company cannot use company endpoints', async () => {
    const r = await get('/api/company', auth)
    expect(r.status).toBe(403)
    expect((await r.json()).error.code).toBe('NO_COMPANY')
    expect((await send('POST', '/api/jobs', { title: 'Dev', description: 'x' }, auth)).status).toBe(403)
    expect((await get('/api/applications', auth)).status).toBe(403)
  })
  it('a candidate can reach candidate endpoints (profile rows are created lazily)', async () => {
    const r = await get('/api/candidate/applications', auth)
    const body = await r.json()
    expect(r.status).toBe(200)
    expect(body.data).toEqual([])
    expect(body.meta).toMatchObject({ page: 1, limit: 20, total: 0 })
    expect(calls).toContain('POST /rest/v1/candidate_profiles')
  })
  it('/auth/me reports role and profile', async () => {
    const r = await get('/api/auth/me', auth)
    const { data } = await r.json()
    expect(r.status).toBe(200)
    expect(data).toMatchObject({ id: USER.id, email: USER.email, role: 'candidate', platformRole: 'candidate', memberships: [] })
  })
  it('refresh without a cookie is a 401', async () => {
    expect((await send('POST', '/api/auth/refresh')).status).toBe(401)
  })
  it('refresh from an untrusted origin is refused (CSRF)', async () => {
    expect((await send('POST', '/api/auth/refresh', undefined, { origin: 'https://evil.example' })).status).toBe(403)
  })
})
