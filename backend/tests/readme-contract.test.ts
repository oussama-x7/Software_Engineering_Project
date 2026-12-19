import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/**
 * Contract test: every endpoint documented in README section 15 must exist at the documented path.
 * It logs in (against a stub of Supabase) with a user of the right role, so auth middleware cannot mask a missing route.
 * Skipped automatically when the repo-level README.md is not present.
 */
const README = path.resolve(__dirname, '../../README.md')
type Ep = { sec: string; method: string; path: string; role: string }

function parseEndpoints(): Ep[] {
  if (!fs.existsSync(README)) return []
  const out: Ep[] = []
  let sec = ''
  for (const line of fs.readFileSync(README, 'utf8').split('\n').slice(0, 1830)) {
    const h = line.match(/^### (15\.\d)/)
    if (h) sec = h[1]
    const r = line.match(/^\| (GET|POST|PUT|PATCH|DELETE) \| `([^`]+)` \| (.*?) \|(?: (.*?) \|)?/)
    if (r && sec) out.push({ sec, method: r[1], path: r[2], role: r[4] ?? 'Public' })
  }
  return out
}
const endpoints = parseEndpoints()

const ADMIN = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', COMP = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', CAND = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
const TOKENS: Record<string, string> = { 'Bearer admin': ADMIN, 'Bearer company': COMP, 'Bearer cand': CAND }
let stub: http.Server, api: http.Server, base = ''

beforeAll(async () => {
  if (!endpoints.length) return
  stub = http.createServer((req, res) => {
    const u = new URL(req.url ?? '/', 'http://x')
    const send = (b: unknown, s = 200) => { res.writeHead(s, { 'content-type': 'application/json', 'content-range': '*/0' }); res.end(JSON.stringify(b)) }
    if (u.pathname === '/auth/v1/user') {
      const id = TOKENS[String(req.headers.authorization)]
      return id ? send({ id, email: 'x@y.dz', email_confirmed_at: '2025-01-01', aud: 'authenticated' }) : send({ code: 401, msg: 'bad' }, 401)
    }
    if (u.pathname === '/rest/v1/platform_admins') return send(u.search.includes(ADMIN) ? [{ user_id: ADMIN }] : [])
    if (u.pathname === '/rest/v1/company_members' && u.search.includes(COMP)) {
      return send([{ id: 'm1', company_id: 'c1', company_role: 'owner', created_at: 'x', companies: { id: 'c1', slug: 'acme', legal_name: 'Acme', trade_name: null, verification_status: 'verified', deleted_at: null } }])
    }
    send([])
  })
  await new Promise<void>((r) => stub.listen(0, '127.0.0.1', r))
  Object.assign(process.env, {
    NODE_ENV: 'test', SUPABASE_URL: `http://127.0.0.1:${(stub.address() as AddressInfo).port}`, SUPABASE_ANON_KEY: 'anon-key-anon-key',
    SUPABASE_SERVICE_ROLE_KEY: 'service-key-service-key', RATE_LIMIT_MAX_REQUESTS: '100000', AUTH_RATE_LIMIT_MAX: '100000', ENABLE_JOB_EXPIRY_WORKER: 'false',
  })
  const { createApp } = await import('../src/app')
  api = createApp().listen(0, '127.0.0.1')
  await new Promise<void>((r) => api.once('listening', r))
  base = `http://127.0.0.1:${(api.address() as AddressInfo).port}`
})
afterAll(() => { stub?.close(); api?.close() })

const tokenFor = (role: string) => (/PA\b/.test(role) ? 'admin' : /Cand/.test(role) ? 'cand' : /Rec|Adm|Own/.test(role) ? 'company' : /Authenticated/i.test(role) ? 'cand' : null)

describe.skipIf(!endpoints.length)('README section 15 endpoints exist', () => {
  it('parsed the endpoint tables', () => expect(endpoints.length).toBeGreaterThanOrEqual(70))
  it.each(endpoints.map((e) => [`${e.method} ${e.path}`, e] as const))('%s', async (_name, e) => {
    const uuid = '11111111-1111-4111-8111-111111111111'
    const url = base + e.path.replace(/:[A-Za-z]+/g, (p) => (/slug/i.test(p) ? 'some-slug' : uuid))
    const token = tokenFor(e.role)
    const res = await fetch(url, {
      method: e.method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: e.method === 'GET' || e.method === 'DELETE' ? undefined : '{}',
    })
    const body: any = await res.json().catch(() => ({}))
    expect(res.status === 404 && body?.error?.message === 'Route not found', `route missing: ${e.method} ${e.path}`).toBe(false)
  })
})
