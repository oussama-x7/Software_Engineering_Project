# Hirina API

Express 5 + TypeScript REST API on top of Supabase (Postgres, Auth, Storage).

```
npm install
cp .env.example .env        # fill SUPABASE_* values
npm run dev                 # http://localhost:4000   (health: /health/live, /health/ready)
npm run create-admin -- admin@hirina.dz 'StrongPassw0rd' Sara Admin
npm test                    # 27 tests (no database needed)
npm run build && npm start
```

## Before the first run: Supabase checklist

1. **Storage buckets** (exact names): `candidate-private` (private), `company-private` (private), `company-public` (**public**, logos/covers are shown on public portals).
2. **Reference data** must be seeded: `wilayas`, `job_categories`, `contract_types`, `industries`, `skills`, and **`application_statuses`** with the codes
   `applied, under_review, shortlisted, interview, accepted, rejected, withdrawn`. `application_status_transitions` should hold the allowed moves (a built-in default is used if the table is empty).
3. **Auth > Providers > Email**: keep "Confirm email" on. **Auth > URL Configuration**: add your frontend URL and redirect URLs. Point the email templates at the frontend so it can call the API:
   - Confirm signup: `{{ .SiteURL }}/verify-email?token_hash={{ .TokenHash }}&type=email` -> frontend calls `POST /api/auth/verify-email`
   - Reset password: `{{ .SiteURL }}/reset-password?token_hash={{ .TokenHash }}` -> frontend calls `POST /api/auth/reset-password`
4. **Triggers**: the API writes `application_status_history` and `profiles` rows itself (using upserts). If you already have DB triggers that do the same, tell me so we avoid duplicates.
5. The API uses the **service-role key**, which bypasses RLS: authorization is enforced in code (tenant scoping on every company query, ownership checks for candidates). Keep RLS enabled anyway to protect direct access.

## Conventions

- Success: `{ "data": ... }`; lists add `"meta": { page, limit, total }`. Errors: `{ "error": { code, message, details?, requestId } }`.
- Auth: `Authorization: Bearer <accessToken>`. Login returns `accessToken` in the body and sets an HttpOnly `hirina_rt` refresh cookie (path `/api/auth`). Frontend must call with `credentials: 'include'` and use `POST /api/auth/refresh` on 401.
- Company users send `X-Company-Id: <uuid>` to pick a company (defaults to their first membership).
- `?lang=ar|fr|en` on read endpoints returns localized `name` (plus all `names`).
- Application statuses are **codes** (`under_review`...); labels come from `GET /api/reference/application-statuses?lang=`.
- Roles returned by `/auth/me`: `role` = `candidate | company | admin` (matches the frontend `UserRole`), plus `platformRole` and company `memberships`.

## Endpoints

**Auth** `/api/auth`: `POST register` · `POST register-company` · `POST login` · `POST refresh` · `POST logout` · `POST verify-email` · `POST forgot-password` · `POST reset-password` · `GET me` · `POST invitations/accept`

**Reference** `/api/reference`: `GET wilayas | categories | contract-types | industries | application-statuses | skills?q=`

**Public** `/api/public`: `GET stats` · `GET featured-companies` · `GET portals/:slug` · `GET portals/:slug/jobs` · `GET portals/:slug/jobs/:jobSlug` (old slugs resolve and report `redirectedFrom`)

**Jobs** `/api/jobs`: `GET /` (q, wilayaId, categoryId, contractTypeId, workMode, experienceLevel, salaryMin/Max, companySlug, postedWithin, page, limit) · `GET /:id` · `POST /:id/apply` (candidate) · `POST /` · `PUT /:id` · `POST /:id/publish` · `POST /:id/close` · `DELETE /:id` (company)

**Candidate** `/api/candidate`: `GET dashboard` · `GET|PUT profile` · `POST|PUT|DELETE education[/:id]` · `POST|PUT|DELETE experiences[/:id]` · `PUT skills` · `PUT languages` · `GET|POST resumes` · `PATCH|DELETE resumes/:id` · `GET resumes/:id/download` · `GET applications[/:id]` · `POST applications/:id/withdraw` · `GET|POST saved-jobs` · `DELETE saved-jobs/:jobId` · `GET interviews` · `PATCH interviews/:id` (confirmed|declined)

**Company** `/api/company`: `GET|PUT /` · `GET dashboard?days=7|30|90` · `GET jobs[/:id]` · verification: `GET|POST verification/documents`, `DELETE verification/documents/:id`, `POST verification/submit` · team: `GET members`, `POST members/invitations`, `DELETE members/invitations/:id`, `PATCH members/:id` · portal: `GET|PUT portal`, `POST|DELETE portal/logo|cover`, `POST portal/publish|unpublish`, `GET portal/slug-availability?slug=`, `PUT portal/slug`

**Applications (company)** `/api/applications`: `GET /` · `GET pipeline?jobId=` (kanban columns) · `GET /:id` (full profile, notes, history, `allowedTransitions`) · `PATCH /:id/status` · `POST /:id/notes` · `PATCH /:id/rating` · `POST /:id/interviews` · `PATCH /:id/interviews/:interviewId` · `GET /:id/resume` (short-lived signed URL)

**Notifications** `/api/notifications`: `GET /` (meta.unread) · `PATCH /:id/read` · `POST read-all` · `GET|PUT preferences`

**Admin** `/api/admin`: `GET overview` · `GET companies[/:id]` · `POST companies/:id/verify|reject|suspend` · `GET users` · `POST users/:id/suspend|reactivate` · `GET jobs` · `POST jobs/:id/moderate` (flag|remove|restore) · `GET reports` · `PATCH reports/:id` · `GET audit-logs` · `GET|POST|PATCH|DELETE reference/:entity` (wilayas, industries, categories, skills, contract-types)

## Roles (company)

`owner` > `admin` > `recruiter`. Recruiters: jobs, applications, notes, interviews. Admins add: delete jobs, company profile, portal, verification, team, full analytics. Owner adds: ownership transfer. Permission map: `src/common/policies/permissions.ts`.

## Design notes & known limits

- **No database transactions.** PostgREST can't run multi-statement transactions, so multi-step writes (company registration, apply, status change) clean up after themselves on failure, and status changes use compare-and-set so two recruiters can't both apply a transition. For strict atomicity, move those flows into Postgres RPC functions later.
- **Applying** copies the chosen CV into an immutable snapshot file, so later edits never alter what a company sees.
- **Public visibility** = job `published` + moderation `ok` + not expired + company `verified`. Salary filters only match jobs with a visible salary, so hidden salaries can't be inferred. There is no salary sorting for the same reason.
- **Uploads** are validated by magic bytes (PDF/DOCX for CVs; PDF/PNG/JPG for verification documents; PNG/JPG/WebP for images). `scan_status` is stored as `skipped` because no antivirus is wired up.
- Suspended users are blocked immediately (ban is checked on every request).
- Not built (needs a decision or a schema change): website identity import / domain verification (teammate), allowed-embed-origins (no column), platform settings (no table), company closure request, admin 2FA (Supabase MFA), OpenAPI file, salary sort.

## Alignment with the project README (section 15)

`npm test` includes `tests/readme-contract.test.ts`, which reads the endpoint tables in the repo-level `README.md` and fails if any documented endpoint is missing. All 76 documented endpoints exist at the documented path. Where the first implementation used a different path, the README path is now the primary one and the old path remains as an alias:

| README path | Also accepted |
|---|---|
| `POST /api/company/verification-documents` | `/api/company/verification/documents` |
| `POST /api/company/members/invite` | `/api/company/members/invitations` |
| `DELETE /api/company/invitations/:id` | `/api/company/members/invitations/:id` |
| `GET /api/admin/stats/overview` | `/api/admin/overview` |
| `PATCH /api/admin/users/:id/status` (`{status: active\|suspended, reason}`) | `POST /api/admin/users/:id/suspend\|reactivate` |
| `POST /api/admin/jobs/:id/unpublish` (`{reason}`) | `POST /api/admin/jobs/:id/moderate` |

New: `GET /api/company/portal/embed` (link, iframe, QR code as data URL) and `PUT /api/company/portal/embed-origins`. Allowed origins are stored in `company_portals.sections_config.embedOrigins` (no dedicated column exists); enforcing them is up to the host serving the embed page (`frame-ancestors`). Public portal responses expose them as `embedAllowedOrigins`.
