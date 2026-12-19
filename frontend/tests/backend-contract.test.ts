import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

/**
 * Contract test between this frontend and the real backend code (../backend), with Supabase replaced by a small stub.
 *  1. every API function the UI uses must hit a route that exists in the backend;
 *  2. the JSON the backend returns must match what the UI mappers/types expect.
 * Skipped automatically if the backend folder is not next to the frontend.
 */
const BACKEND = path.resolve(__dirname, '../../backend/src/app.ts')
const hasBackend = fs.existsSync(BACKEND) && fs.existsSync(path.resolve(__dirname, '../../backend/node_modules'))

const ADMIN = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', COMP = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', CAND = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
const TOKENS: Record<string, string> = { 'Bearer admin': ADMIN, 'Bearer company': COMP, 'Bearer cand': CAND }
const UUID = '11111111-1111-4111-8111-111111111111'

const WILAYA = { id: 16, code: '16', name_ar: 'الجزائر', name_fr: 'Alger', name_en: 'Algiers' }
const JOB_ROW = {
  id: UUID, slug: 'dev-fullstack-ab12cd', title: 'Développeur Full-Stack', company_id: 'c1', work_mode: 'hybrid', experience_level: 'mid',
  salary_min_dzd: 120000, salary_max_dzd: 160000, salary_visible: true, positions_count: 1, published_at: new Date(Date.now() - 2 * 86400_000).toISOString(), expires_at: null,
  companies: { id: 'c1', slug: 'atlas-tech', legal_name: 'Atlas Tech SARL', trade_name: 'Atlas Tech Alger', verification_status: 'verified', deleted_at: null },
  wilayas: WILAYA, contract_types: { id: 1, code: 'cdi', name_ar: 'عقد غير محدد', name_fr: 'CDI', name_en: 'Permanent' },
  job_categories: { id: 3, slug: 'it', parent_id: null, name_ar: 'تقنية', name_fr: 'Développement', name_en: 'Development' },
}
const STATUSES = ['applied', 'under_review', 'shortlisted', 'interview', 'accepted', 'rejected'].map((code, i) => ({
  code, name_fr: code, name_en: code, name_ar: code, is_terminal: i >= 4, sort_order: i + 1, is_active: true,
}))
const TABLES: Record<string, unknown[]> = {
  wilayas: [WILAYA], jobs: [JOB_ROW], application_statuses: STATUSES,
  applications: [{ id: 'a1', job_id: UUID, candidate_id: CAND, company_id: 'c1', status_code: 'applied', submitted_at: new Date().toISOString(), status_updated_at: new Date().toISOString(), rating: 4 }],
  profiles: [{ id: CAND, first_name: 'Nadia', last_name: 'Benali' }],
  candidate_profiles: [{ user_id: CAND, headline: 'Développeuse React', wilaya_id: 16, years_experience: 5 }],
}

let stub: http.Server, api: http.Server, base = ''

beforeAll(async () => {
  if (!hasBackend) return
  stub = http.createServer((req, res) => {
    const u = new URL(req.url ?? '/', 'http://x')
    const send = (b: unknown, s = 200) => { res.writeHead(s, { 'content-type': 'application/json', 'content-range': '*/0' }); res.end(JSON.stringify(b)) }
    if (u.pathname === '/auth/v1/user') {
      const id = TOKENS[String(req.headers.authorization)]
      return id ? send({ id, email: 'x@y.dz', email_confirmed_at: '2025-01-01', aud: 'authenticated' }) : send({ code: 401, msg: 'bad' }, 401)
    }
    if (u.pathname === '/rest/v1/platform_admins') return send(u.search.includes(ADMIN) ? [{ user_id: ADMIN }] : [])
    if (u.pathname === '/rest/v1/company_members' && u.search.includes(COMP)) {
      return send([{ id: 'm1', company_id: 'c1', company_role: 'owner', created_at: 'x', companies: { id: 'c1', slug: 'atlas-tech', legal_name: 'Atlas', trade_name: null, verification_status: 'verified', deleted_at: null } }])
    }
    if (req.method !== 'GET') return send([], 201)
    return send(TABLES[u.pathname.replace('/rest/v1/', '')] ?? [])
  })
  await new Promise<void>((r) => stub.listen(0, '127.0.0.1', r))
  Object.assign(process.env, {
    NODE_ENV: 'test', SUPABASE_URL: `http://127.0.0.1:${(stub.address() as AddressInfo).port}`, SUPABASE_ANON_KEY: 'anon-key-anon-key',
    SUPABASE_SERVICE_ROLE_KEY: 'service-key-service-key', RATE_LIMIT_MAX_REQUESTS: '100000', AUTH_RATE_LIMIT_MAX: '100000', ENABLE_JOB_EXPIRY_WORKER: 'false',
  })
  const { createApp } = await import(/* @vite-ignore */ BACKEND)
  api = createApp().listen(0, '127.0.0.1')
  await new Promise<void>((r) => api.once('listening', r))
  base = `http://127.0.0.1:${(api.address() as AddressInfo).port}/api`
  vi.stubEnv('VITE_API_URL', base)
})
afterAll(() => { stub?.close(); api?.close(); vi.unstubAllEnvs() })

describe.skipIf(!hasBackend)('frontend API layer against the real backend', () => {
  it('every endpoint function used by the UI reaches an existing route', async () => {
    vi.resetModules()
    const { setAccessToken, ApiError } = await import('../src/lib/api')
    const E = await import('../src/lib/endpoints')
    const file = new File([new Uint8Array(20)], 'cv.pdf', { type: 'application/pdf' })
    const as = (token: string | null) => setAccessToken(token)

    const calls: [string, string | null, () => Promise<unknown>][] = [
      ['reference.wilayas', null, () => E.reference.wilayas('fr')],
      ['reference.categories', null, () => E.reference.categories('fr')],
      ['reference.contractTypes', null, () => E.reference.contractTypes('fr')],
      ['reference.industries', null, () => E.reference.industries('fr')],
      ['reference.applicationStatuses', null, () => E.reference.applicationStatuses('fr')],
      ['public.stats', null, () => E.publicApi.stats()],
      ['public.featured', null, () => E.publicApi.featured('fr')],
      ['public.portal', null, () => E.publicApi.portal('atlas-tech', 'fr')],
      ['public.portalJobs', null, () => E.publicApi.portalJobs('atlas-tech', 'fr')],
      ['jobs.search', null, () => E.jobsApi.search({ q: 'dev', wilayaId: 16, page: 1, limit: 6, lang: 'fr' })],
      ['jobs.get', null, () => E.jobsApi.get(UUID, 'fr')],
      ['jobs.apply', 'cand', () => E.jobsApi.apply(UUID, { resumeId: UUID, answers: [] })],
      ['auth.login', null, () => E.authApi.login('a@b.dz', 'x')],
      ['auth.forgotPassword', null, () => E.authApi.forgotPassword('a@b.dz')],
      ['auth.resetPassword', null, () => E.authApi.resetPassword('token-hash-for-contract-test', 'Passw0rd1')],
      ['auth.logout', 'cand', () => E.authApi.logout()],
      ['auth.me', 'cand', () => E.authApi.me()],
      ['auth.register', null, () => E.authApi.register({ email: 'a@b.dz', password: 'Passw0rd1', firstName: 'A', lastName: 'B' })],
      ['auth.registerCompany', null, () => E.authApi.registerCompany({ owner: { email: 'a@b.dz', password: 'Passw0rd1', firstName: 'A', lastName: 'B' }, company: { legalName: 'Acme', wilayaId: 16 } })],
      ['candidate.dashboard', 'cand', () => E.candidateApi.dashboard('fr')],
      ['candidate.updateProfile', 'cand', () => E.candidateApi.updateProfile({ headline: 'x' })],
      ['candidate.resumes', 'cand', () => E.candidateApi.resumes()],
      ['candidate.uploadResume', 'cand', () => E.candidateApi.uploadResume(file)],
      ['candidate.saveJob', 'cand', () => E.candidateApi.saveJob(UUID)],
      ['candidate.respondInterview', 'cand', () => E.candidateApi.respondInterview(UUID, 'confirmed')],
      ['company.uploadDocument', 'company', () => E.companyApi.uploadDocument('commercial_register', file)],
      ['company.submitVerification', 'company', () => E.companyApi.submitVerification()],
      ['company.dashboard', 'company', () => E.companyApi.dashboard(30)],
      ['company.jobs', 'company', () => E.companyApi.jobs({ limit: 50 })],
      ['company.createJob', 'company', () => E.companyApi.createJob({ title: 'Dev', description: 'x' })],
      ['company.publishJob', 'company', () => E.companyApi.publishJob(UUID)],
      ['company.closeJob', 'company', () => E.companyApi.closeJob(UUID)],
      ['company.portal', 'company', () => E.companyApi.portal()],
      ['company.setPortalPublished', 'company', () => E.companyApi.setPortalPublished(true)],
      ['applications.pipeline', 'company', () => E.applicationsApi.pipeline(UUID, 'fr')],
      ['applications.get', 'company', () => E.applicationsApi.get(UUID, 'fr')],
      ['applications.setStatus', 'company', () => E.applicationsApi.setStatus(UUID, { status: 'under_review' })],
      ['applications.addNote', 'company', () => E.applicationsApi.addNote(UUID, 'ok')],
      ['applications.setRating', 'company', () => E.applicationsApi.setRating(UUID, 4)],
      ['applications.scheduleInterview', 'company', () => E.applicationsApi.scheduleInterview(UUID, { scheduledAt: new Date(Date.now() + 864e5).toISOString(), mode: 'video' })],
      ['applications.resume', 'company', () => E.applicationsApi.resume(UUID)],
      ['admin.overview', 'admin', () => E.adminApi.overview()],
      ['admin.companies', 'admin', () => E.adminApi.companies({ status: 'pending', limit: 20, lang: 'fr' })],
      ['admin.company', 'admin', () => E.adminApi.company(UUID, 'fr')],
      ['admin.decide', 'admin', () => E.adminApi.decide(UUID, 'verify')],
    ]

    const missing: string[] = []
    for (const [name, token, fn] of calls) {
      as(token)
      try { await fn() } catch (e) {
        if (e instanceof ApiError && e.status === 404 && e.message === 'Route not found') missing.push(name)
        if (!(e instanceof ApiError)) missing.push(`${name} (non-API error: ${String(e)})`)
      }
    }
    expect(missing, `UI calls an endpoint the backend does not have: ${missing.join(', ')}`).toEqual([])
  })

  it('job search response matches what the job cards render', async () => {
    vi.resetModules()
    const { setAccessToken } = await import('../src/lib/api')
    const { jobsApi } = await import('../src/lib/endpoints')
    const { toCardJob } = await import('../src/lib/mappers')
    setAccessToken(null)
    const page = await jobsApi.search({ lang: 'fr' })
    expect(page.meta.total).toBeGreaterThanOrEqual(0)
    const card = toCardJob(page.items[0], 'fr')
    expect(card).toMatchObject({ id: UUID, title: 'Développeur Full-Stack', company: 'Atlas Tech Alger', place: 'Alger', type: 'CDI', mark: 'AT' })
    expect(card.salary).toContain('120 000')
  })

  it('pipeline response matches the kanban board', async () => {
    vi.resetModules()
    const { setAccessToken } = await import('../src/lib/api')
    const { applicationsApi } = await import('../src/lib/endpoints')
    setAccessToken('company')
    const cols = await applicationsApi.pipeline(undefined, 'fr')
    expect(cols.map((c) => c.status.code)).toEqual(['applied', 'under_review', 'shortlisted', 'interview', 'accepted', 'rejected'])
    const card = cols[0].applications[0]
    expect(card).toMatchObject({ id: 'a1', rating: 4, candidate: { name: 'Nadia Benali', headline: 'Développeuse React' }, job: { id: UUID } })
  })
})
