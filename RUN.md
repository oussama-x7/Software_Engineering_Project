# How to run Hirina (frontend + backend together)

```
Hirina/
├── backend/    Express + TypeScript API  → http://localhost:4000   (talks to Supabase)
├── frontend/   React + Vite website      → http://localhost:8443   (sends /api requests to the backend)
└── package.json  one-command scripts for both
```
In development the website forwards every `/api/...` request to the backend (see `frontend/vite.config.ts`), so the browser only ever talks to `localhost:8443`. That keeps login cookies working with no CORS setup.

## 1. One-time setup

1. Install **Node.js 20 or newer** (nodejs.org, LTS). Check with `node -v`.
2. **Supabase** (your project):
   - Storage: create buckets `candidate-private` (private), `company-private` (private) and `company-public` (**public**).
   - Make sure the reference tables are filled (wilayas, categories, contract types, industries, skills) and `application_statuses` contains: `applied, under_review, shortlisted, interview, accepted, rejected, withdrawn`.
   - While developing, turn **Confirm email** off (Authentication → Providers → Email) to avoid Supabase's email limit. Turn it back on before going live.
3. Install everything (from this folder):
   ```
   npm run install:all
   ```
4. Create the backend settings file:
   ```
   copy backend\.env.example backend\.env        (Windows)
   cp backend/.env.example backend/.env          (Mac / Linux)
   ```
   Open `backend/.env` and fill in the three Supabase values (Project Settings → API): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. **Never commit this file or share the service-role key.**
5. Create your first administrator:
   ```
   npm run create-admin --prefix backend -- admin@yourdomain.dz "StrongPassw0rd1" Sara Admin
   ```

## 2. Run it
```
npm run dev
```
Open **http://localhost:8443**. Backend health check: http://localhost:4000/health/ready (should say `database: ok`).

Other commands: `npm test` (all automated tests), `npm run typecheck`, `npm run build`.

## 3. Test the whole app by hand (about 10 minutes)

| # | As | Do this | Expect |
|---|---|---|---|
| 1 | Visitor | Open the home page | Stats, featured companies and jobs load (empty is normal at first) |
| 2 | Company | Register a company (`/register` → company), upload a PDF/JPG as the document | You land on the company dashboard with "Vérification en cours" |
| 3 | Admin | Log in with the admin account (use the "Accès personnel" link on the login page) → open the pending company → **Approuver** | The company leaves the queue |
| 4 | Company | Log out and in again → **Offres d'emploi** → create a job → **Enregistrer et publier** | The job shows "Publiée" |
| 5 | Company | Dashboard → **Publier le portail** → **Voir le portail** | The public company page shows the job |
| 6 | Candidate | Register as a candidate (use a different email), open the job, **Postuler**, upload a CV | "Candidature envoyée" and the dashboard lists it |
| 7 | Company | **Candidats** (pipeline) → open the candidate → view CV, add a note, rate, change status to *En examen*, schedule an interview | Card moves column; the candidate gets a notification |
| 8 | Candidate | Dashboard | Status updated, interview shown; confirm it |

## 4. If something goes wrong

| Symptom | Likely cause and fix |
|---|---|
| Backend stops with "Invalid environment configuration" | A required value in `backend/.env` is missing; the message names it |
| "Cannot reach the server" in the browser | The backend is not running, or port 4000 is busy (change `PORT` in `backend/.env` **and** `VITE_PROXY_TARGET` for the frontend) |
| `DATABASE_UNAVAILABLE` | Wrong `SUPABASE_URL` or keys in `backend/.env` |
| Registration says "Trop de tentatives" | Either Supabase's email limit (turn Confirm email off, or wait) or the backend limiter: set `AUTH_RATE_LIMIT_MAX=1000` in `backend/.env` and restart |
| Port 8443 already used | Run the frontend on another port: `PORT=5173 npm run dev --prefix frontend` (that origin is already allowed by the backend) |
| Job cannot be published | The company is not verified yet (step 3), or the form misses category / contract type / wilaya / a 30+ character description |
| Portal page says it does not exist | Publish the portal from the company dashboard (step 5) |

## What is not connected on purpose
- The **company website import / branding wizard** (`/company-admin/portal/setup`) and the white-label **preview** page still use demo data: that part belongs to your teammate.
- Sidebar entries such as candidate "Mon profil" / "Notifications" and the admin extra links open the dashboard (the original prototype had no separate screens for them yet). The API for them already exists.
