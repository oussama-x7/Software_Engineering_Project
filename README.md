# DZ-Recruit — Customizable Multi-Company Recruitment Portal for Algeria

> **Working title:** `DZ-Recruit`
> **Module:** Social Engineering — University Software Engineering Project
> **Document type:** Technical README / project documentation
> **Client / Product owner:** Mohammed Mouzaoui — Owner of MakeAcademy (formerly KhadMoney) · [LinkedIn](https://www.linkedin.com/in/mohammed-mouzaoui/)
> **Version of this document:** 0.1.1 (draft)

---

## Status Legend (read this first)

This README documents a software system that is being designed and developed as a university project. To avoid confusion between what exists and what is only designed, **every feature, technology, and security mechanism in this document carries one of the following labels** (or is covered by a section-level label):

| Label | Meaning |
|-------|---------|
| ✅ **Implemented** | Exists in the repository and has been verified to work. *(No item is marked this way by default. The team must update this as work progresses.)* |
| 🟡 **Planned** | Part of the committed project scope; will be built during the project. |
| 🔵 **Proposed** | A design or technology recommendation made in this document; the team has not yet confirmed it. |
| 🟣 **Future** | Out of scope for the first delivery; a possible later improvement. |
| ⚠️ **Needs verification** | Legal, regulatory, or market-specific point that must be confirmed with an authoritative source before being relied upon. |

> **Important:** Unless a section explicitly says otherwise, everything described below is **🟡 Planned** or **🔵 Proposed**. The actual implementation status is tracked in [Project Status](#39-project-status). Where a technology has not been chosen, a placeholder such as `[TO BE DEFINED]` is used.

---

## Table of Contents

- [Quick Start](#quick-start)
1. [Project Overview](#1-project-overview)
2. [Main Objectives](#2-main-objectives)
3. [Actors / User Roles](#3-actors--user-roles)
4. [Core Functionalities](#4-core-functionalities)
5. [Customizable Company Portal](#5-customizable-company-portal)
6. [System Architecture](#6-system-architecture)
7. [Architecture Diagram](#7-architecture-diagram)
8. [Functional Architecture](#8-functional-architecture)
9. [Database Architecture](#9-database-architecture)
10. [Entity Relationship Diagram](#10-entity-relationship-diagram)
11. [Multi-Tenant Architecture](#11-multi-tenant-architecture)
12. [Authentication and Authorization](#12-authentication-and-authorization)
13. [Job Application Workflow](#13-job-application-workflow)
14. [Company Portal Workflow](#14-company-portal-workflow)
15. [API Architecture](#15-api-architecture)
16. [Frontend Architecture](#16-frontend-architecture)
17. [Backend Architecture](#17-backend-architecture)
18. [Security](#18-security)
19. [Data Flow](#19-data-flow)
20. [Algerian Market Localization](#20-algerian-market-localization)
21. [Non-Functional Requirements](#21-non-functional-requirements)
22. [Technology Stack](#22-technology-stack)
23. [Project Structure](#23-project-structure)
24. [Installation and Setup](#24-installation-and-setup)
25. [Environment Variables](#25-environment-variables)
26. [User Stories](#26-user-stories)
27. [Use Case Diagram](#27-use-case-diagram)
28. [Main Business Rules](#28-main-business-rules)
29. [Application Status Lifecycle](#29-application-status-lifecycle)
30. [Notifications](#30-notifications)
31. [Future Improvements](#31-future-improvements)
32. [Testing Strategy](#32-testing-strategy)
33. [Deployment Architecture](#33-deployment-architecture)
34. [Git Workflow](#34-git-workflow)
35. [Contribution Guidelines](#35-contribution-guidelines)
36. [Roadmap](#36-roadmap)
37. [License](#37-license)
38. [Assumptions & Open Questions](#38-assumptions--open-questions)
39. [Project Status](#39-project-status)

---

## Quick Start

> 🔵 **Proposed stack.** The commands below assume the proposed stack in [Section 22](#22-technology-stack) (Node.js + PostgreSQL). If the team selects a different stack, replace these commands accordingly. Full details are in [Section 24](#24-installation-and-setup).

```bash
# 1. Clone
git clone [REPOSITORY_URL] dz-recruit
cd dz-recruit

# 2. Configure environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# edit both files — never commit real secrets

# 3. Start infrastructure (PostgreSQL, Redis, S3-compatible storage, mail catcher)
docker compose up -d

# 4. Backend
cd backend
npm install
npm run db:migrate        # [TO BE DEFINED: depends on chosen ORM / migration tool]
npm run db:seed           # wilayas, categories, roles, application statuses
npm run dev               # http://localhost:4000

# 5. Frontend (new terminal)
cd frontend
npm install
npm run dev               # http://localhost:3000
```

**Default local URLs (proposed):**

| Service | URL |
|---------|-----|
| Frontend (candidate + company dashboard) | `http://localhost:3000` |
| Public company portal (path-based) | `http://localhost:3000/c/<company-slug>` |
| Backend API | `http://localhost:4000/api` |
| Mail catcher (dev only) | `http://localhost:8025` |
| Object storage console (dev only) | `http://localhost:9001` |

---

## 1. Project Overview

### 1.1 What the platform is

`DZ-Recruit` is a **centralized, multi-company recruitment platform** for the Algerian job market. A single platform instance hosts many employers. Each employer receives its **own branded recruitment space** (a "company portal") with a dedicated public URL that can be linked or embedded in the company's official website, while all data, users, and processes are managed centrally.

The platform therefore combines two things:

1. **A central marketplace** where candidates can discover jobs across all companies.
2. **Company-owned recruitment portals** where each employer controls its identity (logo, colors, description, contact information) and its job listings, and manages the applications it receives.

### 1.2 What problem it solves

| Problem | How the platform addresses it |
|---------|-------------------------------|
| Many Algerian SMEs have no dedicated careers page or applicant tracking system, and recruit through social media posts, email, or phone calls. | Each company obtains a ready-made, branded careers page without building its own website feature. |
| CVs arrive scattered across email, messaging apps, and paper, making screening slow and unstructured. | Applications are centralized, structured, and tracked through a defined pipeline. |
| Candidates rarely know the status of an application after submitting it. | Candidates get a status-tracking page and notifications. |
| Generic job boards present every employer in the same template, weakening employer branding. | Company portals reflect each employer's identity. |
| Job offers are often not localized (wilayas, local categories, language). | The data model and UI are designed around Algerian geography, languages, and conventions. |

### 1.3 Why a customizable recruitment portal is useful

- **Employer branding:** A candidate landing on `…/c/acme-dz` sees Acme's logo, colors, and description, not a generic job board.
- **Ownership of the funnel:** Companies can link the portal from their own website, social pages, and printed material, and receive applications directly in one place.
- **Low technical barrier:** No development effort is required on the company's side.
- **Consistency and control:** Branding is configurable within safe limits enforced by the platform (see [Section 5](#5-customizable-company-portal)), which preserves usability, accessibility, and security.
- **Discovery:** Because every portal is part of the same platform, jobs are also discoverable in the central marketplace, giving small companies reach they would not have alone.

### 1.4 How it differs from a traditional job portal

| Aspect | Traditional job board | DZ-Recruit |
|--------|-----------------------|------------|
| Employer presentation | Uniform template for all employers | Per-company branded portal |
| Entry point | Mostly the central site | Central site **and** per-company public URL |
| Employer tooling | Often just "post a job" | Job management + application pipeline + team members + dashboard |
| Embeddability | Rare | Portal link / embeddable widget (🔵 Proposed) |
| Tenancy | Single shared listing space | Multi-tenant with strict per-company isolation |
| Candidate experience | Apply, then no visibility | Application tracking, history, notifications |

### 1.5 Target users

- **Candidates / job seekers** in Algeria (graduates, experienced professionals, technicians, etc.).
- **Employers:** Algerian companies of all sizes, with a particular focus on SMEs and organizations that lack their own applicant tracking system. ⚠️ Whether public institutions, recruitment agencies, or foreign companies operating in Algeria are in scope is an open question (see [Section 38](#38-assumptions--open-questions)).
- **Recruiters / HR staff** acting on behalf of a company.
- **Platform administrators** who verify companies and moderate the platform.

### 1.6 Target market: Algeria

The platform is designed for Algeria: 58 wilayas ⚠️, Algerian mobile number formats, DZD salary display, and Arabic / French / English interfaces with RTL support. See [Section 20](#20-algerian-market-localization) for details and for the items that need verification.

---

## 2. Main Objectives

### 2.1 Business objectives

| # | Objective | Status |
|---|-----------|--------|
| B1 | Give every Algerian company a free-standing, branded recruitment space with a stable public URL. | 🟡 Planned |
| B2 | Reduce the effort for companies to publish jobs and manage applicants. | 🟡 Planned |
| B3 | Give candidates a single place to discover jobs and track applications. | 🟡 Planned |
| B4 | Build trust through company verification before jobs are published. | 🟡 Planned |
| B5 | Provide the platform operator with moderation, reporting, and statistics tools. | 🟡 Planned |
| B6 | Adapt the experience to Algerian geography, languages, and conventions. | 🟡 Planned |

### 2.2 Technical objectives

| # | Objective | Status |
|---|-----------|--------|
| T1 | Implement a **multi-tenant** architecture with strict data isolation between companies. | 🟡 Planned |
| T2 | Provide a documented **REST API** that is separate from the UI. | 🟡 Planned |
| T3 | Implement **role-based access control** at both platform and company level. | 🟡 Planned |
| T4 | Render public company portals that are **fast, SEO-friendly, and responsive**. | 🟡 Planned |
| T5 | Store CVs and documents securely, outside the database, with validation. | 🟡 Planned |
| T6 | Model the application pipeline as an explicit, auditable **state machine**. | 🟡 Planned |
| T7 | Maintain high code quality through layered architecture, automated tests, and CI. | 🟡 Planned |
| T8 | Support Arabic (RTL), French, and English from the data model up. | 🟡 Planned |
| T9 | Design for horizontal scalability of stateless components. | 🔵 Proposed |

### 2.3 Academic objectives

- Apply software engineering practices: requirements analysis, architecture design, database modeling, testing, version control, and documentation.
- Demonstrate understanding of multi-tenant systems, security, and workflow design.

---

## 3. Actors / User Roles

### 3.1 Roles overview

| Role | Scope | Description |
|------|-------|-------------|
| **Anonymous Visitor** | Public | Not logged in. Can browse public jobs and public company portals. |
| **Candidate** | Platform | Job seeker with a profile, CVs, and applications. |
| **Company Owner** | One company | The account that registered the company. Full control of that company's space. |
| **Company Admin** | One company | Manages company settings, portal, jobs, team members. Delegated by the Owner. |
| **Recruiter** | One company | Manages jobs and applications within the company; limited administrative rights. |
| **Platform Admin (Super Admin)** | Whole platform | Operates the platform: verification, moderation, configuration, reporting. |

> 🔵 **Proposed design:** a user account has one **platform role** (`candidate`, `company_member`, `platform_admin`), and company members additionally have a **company role** (`owner`, `admin`, `recruiter`) stored per company membership. A user belonging to several companies can have a different role in each. Whether to allow multi-company membership in the first release is an open question.

### 3.2 Permission matrix

Legend: ✔ allowed · ✘ not allowed · (own) only own resources · (company) only resources of the user's own company

| Capability | Visitor | Candidate | Recruiter | Company Admin | Company Owner | Platform Admin |
|-----------|:------:|:---------:|:---------:|:-------------:|:-------------:|:--------------:|
| Browse public jobs and portals | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Register / log in | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Manage own candidate profile and CVs | ✘ | ✔ (own) | ✘ | ✘ | ✘ | ✘ |
| Apply to a job | ✘ | ✔ | ✘ | ✘ | ✘ | ✘ |
| View own applications and status | ✘ | ✔ (own) | ✘ | ✘ | ✘ | ✔ (support) |
| Save jobs, receive notifications | ✘ | ✔ (own) | ✔ (own) | ✔ (own) | ✔ (own) | ✔ (own) |
| Edit company profile | ✘ | ✘ | ✘ | ✔ (company) | ✔ (company) | ✔ (moderation) |
| Customize portal branding | ✘ | ✘ | ✘ | ✔ (company) | ✔ (company) | ✔ (moderation) |
| Invite / remove company members | ✘ | ✘ | ✘ | ✔ (company, except owner) | ✔ (company) | ✘ |
| Create / edit / publish jobs | ✘ | ✘ | ✔ (company) | ✔ (company) | ✔ (company) | ✘ (can unpublish) |
| Delete jobs | ✘ | ✘ | ✘ | ✔ (company) | ✔ (company) | ✔ (moderation) |
| View applications for company jobs | ✘ | ✘ | ✔ (company) | ✔ (company) | ✔ (company) | ✘ by default ⚠️ |
| Change application status | ✘ | ✘ | ✔ (company) | ✔ (company) | ✔ (company) | ✘ |
| Withdraw own application | ✘ | ✔ (own) | ✘ | ✘ | ✘ | ✘ |
| View company dashboard | ✘ | ✘ | ✔ (limited) | ✔ (company) | ✔ (company) | ✘ |
| Verify / suspend companies | ✘ | ✘ | ✘ | ✘ | ✘ | ✔ |
| Manage users (suspend, reset) | ✘ | ✘ | ✘ | ✘ | ✘ | ✔ |
| Manage categories, wilayas, skills | ✘ | ✘ | ✘ | ✘ | ✘ | ✔ |
| Platform-wide reports and statistics | ✘ | ✘ | ✘ | ✘ | ✘ | ✔ |
| Delete company (account closure) | ✘ | ✘ | ✘ | ✘ | ✔ (request) | ✔ |

### 3.3 Role descriptions

**Anonymous Visitor**
- *Can:* browse published jobs, search/filter, view job details, view public company portals.
- *Cannot:* apply, save jobs, see any private data. Prompted to register or log in on apply.

**Candidate**
- *Can:* manage own profile and CVs; apply; track and withdraw own applications; save jobs; receive notifications.
- *Cannot:* see other candidates' data; see company-internal notes; access company or admin areas.

**Recruiter**
- *Can:* create and edit job drafts (and publish, if permitted by company policy — see open questions), review applications, move applications through the pipeline, add internal notes, schedule interviews.
- *Cannot:* edit branding, manage team members, change company legal information, or access another company's data.

**Company Admin**
- *Can:* everything a Recruiter can, plus edit company profile and portal, manage team members (except the Owner), view the full dashboard.
- *Cannot:* remove the Owner, transfer ownership, or close the company account.

**Company Owner**
- *Can:* everything a Company Admin can, plus transfer ownership and request account closure.
- *Cannot:* bypass platform moderation or verification requirements.

**Platform Admin / Super Admin**
- *Can:* verify, reject, or suspend companies; moderate jobs; manage users; manage reference data; configure the platform; view statistics.
- *Cannot (by policy, 🔵 Proposed):* silently read candidate applications of a company. Any exceptional access (e.g., abuse investigation) must be logged in the audit log. ⚠️ Privacy obligations for this should be verified.

---

## 4. Core Functionalities

> All functionalities below are **🟡 Planned** unless marked otherwise. Items marked 🟣 are future.

### 4.1 Candidate functionalities

| # | Feature | Description |
|---|---------|-------------|
| C1 | **Registration / login** | Email + password registration; email verification; login; password reset. Optional social login is 🟣 Future. |
| C2 | **Profile management** | Personal information, headline, summary, wilaya of residence, phone (Algerian format), languages, links. |
| C3 | **Education & experience** | Add, edit, and remove education and work experience entries. |
| C4 | **Skills** | Select skills from a managed list; set proficiency level. |
| C5 | **CV management** | Upload multiple CVs (PDF/DOCX), mark one as default, rename, delete. CVs are private to the candidate until used in an application. |
| C6 | **Job search** | Keyword search across title, company, and description. |
| C7 | **Job filtering** | Filter by wilaya, category, contract type, experience level, work mode (on-site/remote/hybrid), salary range (DZD), publication date, company. |
| C8 | **Job details** | Full description, requirements, benefits, deadline, company summary, link to company portal. |
| C9 | **Apply for jobs** | Select CV, optional cover letter, answer optional screening questions, confirm and submit. |
| C10 | **Application tracking** | List of applications with current status and status history timeline. |
| C11 | **Withdraw application** | Withdraw an application that is not yet in a terminal state. |
| C12 | **Saved jobs** | Bookmark jobs; view and remove them. |
| C13 | **Notifications** | In-app notifications for status changes and interview invitations; email notifications (🔵 Proposed). |
| C14 | **Interaction with companies** | View interview invitations and respond (accept / request another time); receive company messages tied to an application (🔵 Proposed, scope to be confirmed). |
| C15 | **Account settings** | Change password, language, notification preferences, delete account. |

### 4.2 Company functionalities

| # | Feature | Description |
|---|---------|-------------|
| E1 | **Company registration** | Create the company account: legal name, trade name, sector, size, wilaya, contact email/phone, registration identifiers (⚠️ which are required needs verification). |
| E2 | **Verification submission** | Upload supporting documents for platform verification. |
| E3 | **Company profile** | Description, sector, size, founding year, address, website, social links. |
| E4 | **Branding customization** | Logo, cover image, primary/secondary colors, tagline (see [Section 5](#5-customizable-company-portal)). |
| E5 | **Recruitment portal customization** | Portal title, intro text, section visibility, layout variant (from a limited set), default language. |
| E6 | **Portal URL generation** | Unique slug generated and validated; public URL displayed with copy/share/embed options. |
| E7 | **Job offer management** | Create, edit, duplicate, publish, unpublish, close, and archive jobs; draft mode; expiry date. |
| E8 | **Application management** | List and filter applications per job; view candidate profile and CV; download CV (access-controlled). |
| E9 | **Recruitment pipeline** | Move applications through statuses; bulk actions (🔵 Proposed). |
| E10 | **Candidate management** | Internal notes, ratings, tags; talent pool for candidates who applied before (🔵 Proposed). |
| E11 | **Interview scheduling (basic)** | Record interview date/time/location/link and notify the candidate. Calendar integration is 🟣 Future. |
| E12 | **Team management** | Invite recruiters/admins by email, change role, deactivate member. |
| E13 | **Company dashboard** | Number of active jobs, applications per job, pipeline funnel, recent activity, portal visits (🔵 Proposed). |
| E14 | **Notifications** | New application, team events, job expiring, verification outcome. |

### 4.3 Administrator functionalities

| # | Feature | Description |
|---|---------|-------------|
| A1 | **Platform management** | Platform-wide settings: supported languages, application limits, file size limits, maintenance mode. |
| A2 | **Company verification** | Review submitted documents; approve, reject (with reason), or request more information; suspend verified companies. |
| A3 | **User management** | Search users; suspend/reactivate; force password reset; view role and activity metadata. |
| A4 | **Job moderation** | Review reported or flagged jobs; unpublish; contact company; maintain moderation history. |
| A5 | **Portal moderation** | Review portal content (logos, descriptions) when reported; revert branding to defaults. |
| A6 | **Reference data management** | CRUD for job categories, skills, wilayas/locations, contract types, application statuses (statuses mostly fixed). |
| A7 | **Reports** | Reports of abuse, flagged content, verification queue. |
| A8 | **Statistics** | Registered users, companies, active jobs, applications per period, top categories/wilayas. |
| A9 | **Audit log review** | Search and filter audit logs by actor, entity, and time. |
| A10 | **Platform configuration** | Reserved slugs list, email templates, feature flags. |

---

## 5. Customizable Company Portal

> This is the core differentiating feature of the project.

### 5.1 Concept

A **company portal** is a public, candidate-facing recruitment website belonging to one company, generated and hosted by the platform from the data and settings the company provides. It is **not** a separate application per company: all portals are rendered by the same platform codebase using the company's **portal configuration** as input (a *tenant-aware rendering model*).

### 5.2 End-to-end idea

```
Company A creates an account
   → platform admin verifies the company
   → Company A configures identity (logo, colors, description, contacts)
   → Company A publishes jobs
   → platform provides a unique recruitment URL  (e.g. /c/company-a)
   → Company A shares that URL on its official website, social media, emails
   → candidates open the portal, browse Company A's jobs, and apply
   → applications land in Company A's private recruitment dashboard
```

### 5.3 What a company can customize

| Element | Details | Constraints (🔵 Proposed) |
|---------|---------|---------------------------|
| **Logo** | Square/rectangular logo shown in header and job cards. | PNG/JPEG/WebP/SVG-sanitized, max size limit, server-side re-encoding, dimension limits. |
| **Cover image** | Banner at top of the portal. | Same validation; optional. |
| **Primary color** | Buttons, links, highlights. | Must pass a **minimum contrast check** against text color to keep the portal accessible; platform proposes an accessible text color automatically. |
| **Secondary / accent color** | Badges, section accents. | Same contrast validation. |
| **Tagline & introduction** | Short text shown in the hero section. | Length limit; plain text or restricted formatting (no raw HTML). |
| **Company description** | "About us" section. | Restricted rich text (sanitized). |
| **Contact information** | Public email, phone, address, website, social links. | Company chooses which to publish. Private contacts are never exposed. |
| **Section visibility** | Show/hide: About, Benefits, Team culture, Contact. | Predefined sections only. |
| **Layout variant** | Choose among a small set of templates (e.g., "Classic", "Compact", "Cards"). | Platform-controlled templates. |
| **Default language** | Arabic, French, or English as default portal language. | Candidates can still switch. |
| **Custom CSS / JS** | **Not allowed** in the initial design. | Prevents XSS, layout breakage, and branding abuse. |

> **Design principle:** Companies customize **data and tokens** (colors, images, text), not code. The platform owns the templates. This keeps portals secure, consistent, and accessible.

### 5.4 Dedicated URL

The portal URL is derived from a unique, immutable-by-default **slug** (e.g. `acme-dz`).

| Strategy | Example | Status | Notes |
|----------|---------|--------|-------|
| **Path-based** | `https://dz-recruit.example/c/acme-dz` | 🟡 Planned (MVP) | Simplest; no DNS or TLS wildcard required. |
| **Subdomain-based** | `https://acme-dz.dz-recruit.example` | 🔵 Proposed | Stronger perceived separation; requires wildcard DNS and wildcard TLS certificate, and host-based tenant resolution. |
| **Custom domain** | `https://careers.acme.dz` | 🟣 Future | Requires domain verification, per-domain TLS issuance, and DNS instructions. |

**Slug rules (🔵 Proposed):**
- Lowercase letters, digits, hyphens; 3–40 characters; must not start or end with a hyphen.
- Unique across the platform (case-insensitive).
- A **reserved list** is blocked (`admin`, `api`, `www`, `login`, `register`, `support`, `jobs`, `companies`, etc.).
- Generated automatically from the company name, editable once before first publish; later changes create a **redirect from the old slug** so shared links do not break.
- The portal is only publicly reachable once the company is **verified** and the portal is **published**.

### 5.5 Public candidate-facing portal page

Typical structure of `/c/:slug`:

1. **Header:** logo, company name, language switcher, link to "All jobs on DZ-Recruit".
2. **Hero:** cover image, tagline, short intro.
3. **Open positions:** list of the company's published and non-expired jobs, with search and filters (wilaya, category, contract type).
4. **About / Benefits / Contact:** sections enabled by the company.
5. **Footer:** "Powered by DZ-Recruit" attribution, legal/privacy links.

Each job has its own public page: `/c/:slug/jobs/:jobSlug`.

**Public vs private data:** the portal only exposes fields explicitly flagged as public (see [Section 11](#11-multi-tenant-architecture)). Application counts, internal notes, candidate data, team members, and draft jobs are never exposed.

### 5.6 How the portal remains connected to the centralized platform

- All portals read from the **same database and API**; there is no per-company deployment.
- Jobs published through a portal also appear in the **central marketplace** (unless the company opts out — ⚠️ open question).
- **Candidate accounts are global:** a candidate has one account and one profile that works across all company portals; applying from a company portal does not require a separate account.
- **Branding is presentation-only:** authentication, application logic, validation, security, and notifications are provided by the platform and are not customizable.
- The platform can **suspend** a portal or **revert** branding if it violates rules.

### 5.7 How candidates know which company they are applying to

To avoid ambiguity and phishing-like confusion, the apply flow always shows:

- Company name and logo, **verified badge** if the company is verified.
- The job title and the link to the company's portal.
- A confirmation step summarizing: *"You are applying to **{Job title}** at **{Company name}** using **{CV name}**."*
- A confirmation email/notification after submission naming the company.
- The platform header/footer remains visible so users know the portal is hosted by the platform.

### 5.8 Sharing and embedding the portal in an external website

| Method | Description | Status |
|--------|-------------|--------|
| **Link** | Company copies the portal URL and puts it on its website ("Careers" button), email signatures, or social media. | 🟡 Planned |
| **QR code** | Platform generates a QR code for the portal URL for printed material. | 🔵 Proposed |
| **iframe embed** | Company embeds the portal (or just the job list) in an `<iframe>` on its site. A dedicated embed route (`/embed/c/:slug`) with a compact layout is provided. | 🔵 Proposed |
| **JavaScript widget** | A small script renders a jobs list into a `<div>` using the public API. | 🟣 Future |
| **Custom domain** | The portal is served at the company's own domain. | 🟣 Future |

**iframe example (🔵 Proposed):**

```html
<iframe
  src="https://dz-recruit.example/embed/c/acme-dz/jobs"
  title="Acme careers"
  width="100%"
  height="800"
  style="border:0"
  loading="lazy">
</iframe>
```

**Technical considerations for embedding (🔵 Proposed):**
- Normal platform pages send `X-Frame-Options: DENY` / `Content-Security-Policy: frame-ancestors 'none'` to prevent clickjacking.
- Only the **embed routes** allow framing, and only from the **allow-listed origins** the company registered (e.g., `https://www.acme.dz`), via `Content-Security-Policy: frame-ancestors <allowed origins>`.
- Login and the actual **apply/submit** step should open in the top-level platform window (or a popup), not inside the iframe, to prevent clickjacking and third-party cookie problems.
- Embed routes must not expose any more data than the public portal.

---
## 6. System Architecture

> 🔵 **Proposed architecture.** The team has not yet fixed the final technologies; the architecture is expressed in technology-neutral terms first.

### 6.1 Architectural style

A **layered, API-first, modular monolith** is proposed:

- A **single backend application** exposing a REST API, internally organized into cohesive modules (auth, companies, jobs, applications, etc.).
- One or more **frontend applications/areas** consuming that API.
- **Stateless** application servers, with state held in the database, cache, and object storage.

*Why a modular monolith and not microservices?* For a university-scale project and a small team, a modular monolith gives clear boundaries and clean layering without the operational overhead of distributed systems. Module boundaries allow later extraction of services (e.g., notifications) if needed.

The data path is:

```
Frontend → API layer → Backend services (business logic) → Data access → Database
                                 ↘ File storage    ↘ Notification service
```

### 6.2 Components and responsibilities

| Component | Responsibility | Communicates with |
|-----------|----------------|-------------------|
| **Frontend (web app)** | UI for candidates, company dashboard, admin dashboard; renders public company portals; handles i18n/RTL; holds UI state. | Backend REST API over HTTPS (JSON). |
| **Public company portals** | Server-rendered (SSR/ISR) public pages for each company, SEO-friendly; styled from the company's branding tokens. | Public (unauthenticated) API endpoints. |
| **Candidate interface** | Profile, CVs, job search, applications, notifications. | Authenticated API endpoints (candidate role). |
| **Company dashboard** | Company profile, portal customization, jobs, applications, team, analytics. | Authenticated API endpoints (company roles). |
| **Admin dashboard** | Verification, moderation, user management, reference data, statistics. | Authenticated API endpoints (platform admin role). |
| **API layer** | Routing, request parsing, validation, authentication, authorization, rate limiting, error formatting, versioning. | Frontend, backend services. |
| **Authentication / Authorization** | Credential verification, token/session issuance, RBAC checks, tenant context resolution. | API layer, database, cache. |
| **Business logic (services)** | Domain rules: verification gate, application state machine, uniqueness rules, expiry rules. | Repositories, storage, notifications. |
| **Data access layer** | Encapsulates queries; enforces tenant scoping on every company-owned query. | Database. |
| **Database (relational)** | Source of truth for all structured data. | Data access layer. |
| **File storage** | Stores CVs, logos, cover images, verification documents outside the DB. | Backend services (signed URLs). |
| **Notification service** | Creates in-app notifications; sends emails (🔵 Proposed) through a queue and provider. | Backend services, email provider, queue. |
| **Background worker** | Processes asynchronous jobs: sending emails, expiring jobs, cleaning files, generating reports. | Queue, database, storage. |
| **Cache (optional)** | Caches public portal/job reads, rate-limit counters, sessions/token denylist. | API layer. |

### 6.3 Communication

- **Browser ↔ Backend:** HTTPS, JSON REST API; authentication via token/cookie (see [Section 12](#12-authentication-and-authorization)).
- **Backend ↔ Database:** pooled connections using parameterized queries through the data access layer.
- **Backend ↔ File storage:** the backend either streams uploads after validation, or issues **short-lived signed URLs**; private files are never public.
- **Backend ↔ Notification/Worker:** asynchronous via a job queue so API response time does not depend on email delivery.

### 6.4 Authentication / authorization placement

Authentication and authorization are enforced **in the backend** (never trusted from the frontend). Frontend route guards exist only for user experience.

### 6.5 Public portal rendering

Two options exist; the choice is part of [TO BE DEFINED]:

| Option | Description | Trade-off |
|--------|-------------|-----------|
| **A. Same frontend app, tenant-aware routes** (proposed) | `/c/:slug` routes rendered server-side from public API data. | Simplest; one deployment; works for path-based URLs; subdomain support added via host-based rewrite. |
| **B. Separate public-portal app** | Dedicated app only for public portals. | Better isolation of public traffic; extra deployment complexity. |

---

## 7. Architecture Diagram

```mermaid
flowchart TB
    subgraph Users["Users"]
        V["Visitor"]
        C["Candidate"]
        R["Company Owner / Admin / Recruiter"]
        A["Platform Admin"]
    end

    subgraph Frontend["Frontend"]
        CP["Public Company Portal"]
        CI["Candidate Interface"]
        CD["Company Dashboard"]
        AD["Admin Dashboard"]
    end

    subgraph Backend["Backend"]
        API["REST API Layer"]
        AUTH["Authentication and Authorization"]
        BL["Business Logic Services"]
        DAL["Data Access Layer"]
    end

    DB[("Relational Database")]
    CACHE[("Cache")]
    FS[("File Storage - CVs, logos, documents")]
    Q["Job Queue"]
    NS["Notification Service"]
    MAIL["Email Provider"]

    V --> CP
    C --> CI
    C --> CP
    R --> CD
    A --> AD

    CP --> API
    CI --> API
    CD --> API
    AD --> API

    API --> AUTH
    AUTH --> BL
    API --> CACHE
    BL --> DAL
    DAL --> DB
    BL --> FS
    BL --> Q
    Q --> NS
    NS --> MAIL
    NS --> DB
```

**Reading the diagram:** every user type reaches the system through a frontend area; every frontend area talks only to the API layer; the API layer authenticates and authorizes before business logic runs; business logic is the only layer that talks to the database (via the data access layer), file storage, and the notification queue.

---

## 8. Functional Architecture

```mermaid
flowchart LR
    AUTH["Authentication and Access Control"]
    CM["Company Management"]
    PC["Portal Customization"]
    JM["Job Management"]
    CAN["Candidate Management"]
    APP["Application Management"]
    NOT["Notifications"]
    ADM["Administration"]
    ANA["Analytics"]
    LOC["Reference Data and Localization"]
    FILE["File Management"]
    AUD["Audit Logging"]

    AUTH --> CM
    AUTH --> CAN
    AUTH --> ADM
    CM --> PC
    CM --> JM
    LOC --> JM
    LOC --> CAN
    JM --> APP
    CAN --> APP
    FILE --> CAN
    FILE --> CM
    APP --> NOT
    JM --> NOT
    ADM --> CM
    ADM --> JM
    APP --> ANA
    JM --> ANA
    AUTH --> AUD
    ADM --> AUD
    APP --> AUD
```

### 8.1 Module descriptions

| Module | Responsibility | Key rules |
|--------|----------------|-----------|
| **Authentication & Access Control** | Registration, login, email verification, password reset, token/session management, RBAC, tenant context. | Passwords hashed; account lockout/rate limiting; role checks on every protected route. |
| **Company Management** | Company registration, profile, verification status, team members and invitations. | Only verified companies can publish. Exactly one owner per company. |
| **Portal Customization** | Branding tokens, portal content, slug management, publish/unpublish portal, embed settings. | Only whitelisted fields; contrast validation; reserved slugs. |
| **Job Management** | Job lifecycle: draft → published → closed/expired/archived; categories, locations, skills association. | Closed/expired jobs cannot receive applications. |
| **Candidate Management** | Candidate profile, education, experience, skills, CVs, saved jobs. | Candidate data private to the candidate and to companies they applied to. |
| **Application Management** | Application submission, uniqueness check, pipeline state machine, status history, internal notes, interviews. | Validates transitions; records every change. |
| **Notifications** | Event-driven in-app and email notifications; preferences. | Never blocks the main transaction; retry on failure. |
| **Administration** | Verification queue, moderation, user management, reference data, platform config. | All admin actions are audited. |
| **Analytics** | Aggregations for company dashboards and platform statistics. | Company analytics scoped to company; platform analytics admin-only. |
| **Reference Data & Localization** | Wilayas, categories, skills, contract types, translations. | Multilingual labels (ar/fr/en). |
| **File Management** | Upload validation, storage, signed access, deletion. | Private bucket; type/size/content validation. |
| **Audit Logging** | Append-only record of sensitive operations. | Never editable by application users. |

---

## 9. Database Architecture

> 🔵 **Proposed schema.** A relational database is proposed because the domain is strongly relational (companies ↔ users ↔ jobs ↔ applications) and requires transactional integrity (e.g., "one application per candidate per job"). The concrete DBMS is `[TO BE DEFINED]`; the design below targets **PostgreSQL** conventions (UUID, `jsonb`, partial indexes, row-level security) and can be adapted to MySQL/MariaDB.

### 9.1 Design decisions

- **UUID primary keys** (or ULIDs) for publicly referenced entities to avoid enumerable IDs (important for tenant safety); integer keys are acceptable for pure reference tables.
- **Single database, shared schema, `company_id` column** on every company-owned table (see [Section 11](#11-multi-tenant-architecture)).
- **Single `users` table** for authentication; **role-specific profile tables** (`candidate_profiles`) hold role-specific data. Company membership is stored in `company_members`, so one user can in principle belong to several companies.
- **Reference tables** (`wilayas`, `job_categories`, `skills`, `contract_types`) have **multilingual name columns** (`name_ar`, `name_fr`, `name_en`).
- **Application status** is a constrained enum/reference table, and **every change is stored** in `application_status_history`.
- **Soft deletion** (`deleted_at`) for companies, jobs, and users where history must be preserved.
- Timestamps `created_at`, `updated_at` on all tables (omitted below for brevity unless relevant).
- `recruiter_profiles` from the original idea is **merged into `company_members`** (it only holds recruiter-specific job title and membership data), which avoids a table with no independent identity.

### 9.2 Tables

#### Identity and access

**`users`** — one row per account (candidate, company member, admin).

| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID, **PK** | |
| `email` | varchar, **unique**, not null | Stored lowercase. |
| `password_hash` | varchar, not null | Output of a slow password hash (see [Section 18](#18-security)). |
| `platform_role` | enum(`candidate`,`company_member`,`platform_admin`) | |
| `first_name`, `last_name` | varchar | |
| `phone` | varchar | Normalized to E.164 (`+213…`). |
| `preferred_language` | enum(`ar`,`fr`,`en`) | |
| `email_verified_at` | timestamp, nullable | |
| `status` | enum(`pending`,`active`,`suspended`,`deleted`) | |
| `last_login_at` | timestamp | |
| `deleted_at` | timestamp, nullable | Soft delete. |

**`refresh_tokens`** — 🔵 if refresh-token strategy is used.

| Field | Notes |
|-------|-------|
| `id` PK, `user_id` **FK → users.id**, `token_hash`, `expires_at`, `revoked_at`, `user_agent`, `ip_address`, `replaced_by_id` | Only the **hash** of the token is stored. |

**`password_reset_tokens` / `email_verification_tokens`** — `id`, `user_id` FK, `token_hash`, `expires_at`, `used_at`. (Can be a single `one_time_tokens` table with a `type` column.)

#### Companies and tenancy

**`companies`** — the **tenant** entity.

| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID, **PK** | Tenant identifier. |
| `legal_name` | varchar, not null | |
| `trade_name` | varchar | Display name. |
| `slug` | varchar, **unique** (case-insensitive) | Portal URL identifier. |
| `industry_id` | **FK → industries.id** | Sector. |
| `size_range` | enum(`1-10`,`11-50`,`51-200`,`201-500`,`500+`) | |
| `wilaya_id` | **FK → wilayas.id** | Headquarters wilaya. |
| `address_line`, `commune` | varchar | See [Section 20](#20-algerian-market-localization). |
| `website_url`, `public_email`, `public_phone` | varchar | Public contact info. |
| `private_contact_email` | varchar | Not exposed publicly. |
| `registration_identifiers` | jsonb | e.g. commercial register / tax identifiers. ⚠️ Which identifiers are required needs verification. |
| `verification_status` | enum(`unverified`,`pending`,`verified`,`rejected`,`suspended`) | Drives publish permission. |
| `verified_at`, `verified_by` (**FK → users.id**) | | |
| `description` | text | Sanitized rich text. |
| `founded_year` | smallint | |
| `deleted_at` | timestamp | |

**`company_members`** — membership of a user in a company (replaces `company_users` + `recruiter_profiles`).

| Field | Notes |
|-------|-------|
| `id` PK | |
| `company_id` **FK → companies.id** | |
| `user_id` **FK → users.id** | |
| `company_role` enum(`owner`,`admin`,`recruiter`) | |
| `job_title` varchar | Recruiter's title (from the former recruiter profile). |
| `status` enum(`invited`,`active`,`deactivated`) | |
| `invited_by` FK → users.id, `joined_at` | |
| **Unique** (`company_id`, `user_id`) | One membership per user per company. |
| Constraint | Exactly one `owner` per company (partial unique index on `company_id` where `company_role='owner'`). |

**`company_invitations`** — `id`, `company_id` FK, `email`, `company_role`, `token_hash`, `expires_at`, `accepted_at`, `invited_by` FK.

**`company_verification_documents`** — `id`, `company_id` FK, `document_type`, `storage_key`, `uploaded_by` FK, `review_status`, `reviewed_by` FK, `review_note`, `reviewed_at`.

**`company_portals`** — one-to-one with `companies`; holds public presentation and branding.

| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID PK | |
| `company_id` | **FK → companies.id, unique** | 1:1. |
| `is_published` | boolean | Portal publicly reachable only if company verified **and** this is true. |
| `logo_file_id` | FK → files.id | |
| `cover_file_id` | FK → files.id | |
| `primary_color`, `secondary_color` | char(7) | Hex, validated + contrast checked. |
| `tagline` | varchar(160) | |
| `intro_text` | text | Sanitized. |
| `layout_variant` | enum(`classic`,`compact`,`cards`) | |
| `default_language` | enum(`ar`,`fr`,`en`) | |
| `sections_config` | jsonb | Which sections are visible. |
| `social_links` | jsonb | |
| `embed_allowed_origins` | text[] / jsonb | Used for `frame-ancestors`. |
| `custom_domain` | varchar, nullable, unique | 🟣 Future. |

**`portal_slug_history`** — `id`, `company_id` FK, `old_slug` (unique), `changed_at`. Used for redirects.

#### Reference data and localization

**`wilayas`** — `id` (PK, smallint; official code), `code`, `name_ar`, `name_fr`, `name_en`, `is_active`. ⚠️ The official list and codes (58 wilayas after the 2019 reorganization) must be verified from an official source before seeding.

**`communes`** *(optional, 🔵)* — `id`, `wilaya_id` **FK**, `name_ar`, `name_fr`. Only if commune-level data is needed.

**`industries`** — `id`, `name_ar`, `name_fr`, `name_en`.

**`job_categories`** — `id`, `parent_id` (self FK, nullable), `slug`, `name_ar`, `name_fr`, `name_en`, `is_active`.

**`skills`** — `id`, `slug`, `name_ar`, `name_fr`, `name_en`, `category`, `is_active`.

**`contract_types`** — `id`, `code` (`cdi`,`cdd`,`internship`,`freelance`,`apprenticeship`,…), multilingual names. ⚠️ Local contract naming/legal categories need verification.

**`files`** — metadata for all stored files.

| Field | Notes |
|-------|-------|
| `id` PK, `owner_user_id` FK, `company_id` FK nullable | Ownership / tenant. |
| `purpose` enum(`cv`,`logo`,`cover`,`verification_doc`) | |
| `storage_key` | Key/path in object storage (not user-controlled). |
| `original_name`, `mime_type`, `size_bytes`, `checksum_sha256` | |
| `scan_status` enum(`pending`,`clean`,`infected`,`skipped`) | 🔵 if malware scanning adopted. |
| `visibility` enum(`private`,`public`) | CVs and verification docs are `private`; logos `public`. |

#### Candidates

**`candidate_profiles`** — 1:1 with `users` where `platform_role='candidate'`.

| Field | Notes |
|-------|-------|
| `user_id` | **PK and FK → users.id** |
| `headline`, `summary` | |
| `wilaya_id` FK → wilayas.id | Residence. |
| `date_of_birth` | Optional; ⚠️ sensitive; evaluate necessity. |
| `years_experience` | |
| `desired_job_category_id` FK | Optional. |
| `expected_salary_dzd` | Optional integer. |
| `languages` jsonb | e.g. `[{"lang":"ar","level":"native"}]`. |
| `profile_visibility` | `private` by default (🔵). |
| `links` jsonb | LinkedIn, portfolio, etc. |

**`candidate_education`** — `id`, `candidate_id` FK, `institution`, `degree`, `field_of_study`, `start_year`, `end_year`.

**`candidate_experiences`** — `id`, `candidate_id` FK, `company_name`, `title`, `start_date`, `end_date`, `description`.

**`candidate_skills`** — junction `candidate_id` FK, `skill_id` FK, `level`; **PK** (`candidate_id`, `skill_id`).

**`resumes`** — `id` PK, `candidate_id` FK, `file_id` FK → files.id, `label`, `is_default`, `created_at`. (Partial unique index: one default per candidate.)

#### Jobs

**`jobs`** — **tenant-owned**.

| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID PK | |
| `company_id` | **FK → companies.id, not null** | Tenant key. |
| `created_by` | FK → users.id | |
| `title` | varchar | |
| `slug` | varchar | **Unique per company** (`company_id`, `slug`). |
| `description`, `requirements`, `benefits` | text | Sanitized. |
| `category_id` | FK → job_categories.id | |
| `contract_type_id` | FK → contract_types.id | |
| `wilaya_id` | FK → wilayas.id | Job location. |
| `work_mode` | enum(`onsite`,`remote`,`hybrid`) | |
| `experience_level` | enum(`entry`,`junior`,`mid`,`senior`,`lead`) | |
| `salary_min_dzd`, `salary_max_dzd` | integer, nullable | |
| `salary_visible` | boolean | |
| `positions_count` | smallint | |
| `status` | enum(`draft`,`published`,`closed`,`expired`,`archived`,`removed_by_admin`) | |
| `published_at`, `expires_at`, `closed_at` | timestamp | |
| `moderation_status` | enum(`ok`,`flagged`,`removed`) | |
| `language` | enum(`ar`,`fr`,`en`) | Language of the posting. |
| `deleted_at` | timestamp | |

**`job_skills`** — junction (`job_id` FK, `skill_id` FK, `is_required`); PK (`job_id`, `skill_id`).

**`job_screening_questions`** *(optional, 🔵)* — `id`, `job_id` FK, `question`, `type`, `is_required`, `position`.

**`saved_jobs`** — `candidate_id` FK, `job_id` FK, `created_at`; **PK** (`candidate_id`, `job_id`).

**`job_reports`** — `id`, `job_id` FK, `reporter_user_id` FK, `reason`, `status`, `reviewed_by`.

#### Applications

**`applications`** — links a candidate to a job; **tenant-owned** (denormalized `company_id`).

| Field | Notes |
|-------|-------|
| `id` UUID PK | |
| `job_id` **FK → jobs.id** | |
| `company_id` **FK → companies.id** | Denormalized from job for tenant filtering and indexing. Must always equal `jobs.company_id` (enforced via composite FK or trigger). |
| `candidate_id` **FK → candidate_profiles.user_id** | |
| `resume_id` FK → resumes.id | CV chosen. |
| `resume_file_snapshot_id` FK → files.id | A **snapshot** copy/reference so later CV deletion/replacement does not alter the submitted application. |
| `cover_letter` | text |
| `status_id` **FK → application_statuses.id** | Current status. |
| `submitted_at`, `status_updated_at` | |
| `withdrawn_at` | |
| `rating` smallint (1–5), nullable | Internal. |
| **Unique** (`job_id`, `candidate_id`) | Enforces "no double application" (if re-application is later allowed, relax this and add a rule). |

**`application_statuses`** — reference: `id`, `code` (`applied`,`under_review`,`shortlisted`,`interview`,`accepted`,`rejected`,`withdrawn`), `name_ar/fr/en`, `is_terminal`, `sort_order`.

**`application_status_transitions`** *(optional, 🔵)* — `from_status_id`, `to_status_id`; defines allowed transitions in data instead of code.

**`application_status_history`** — append-only.

| Field | Notes |
|-------|-------|
| `id` PK, `application_id` FK, `company_id` FK | |
| `from_status_id` FK (nullable for first), `to_status_id` FK | |
| `changed_by` FK → users.id | Candidate (withdraw) or company member. |
| `reason`/`note` text | Optional message visible to the candidate (🔵). |
| `created_at` | |

**`application_notes`** — internal notes: `id`, `application_id` FK, `company_id` FK, `author_id` FK, `body`, `created_at`. **Never** visible to the candidate.

**`application_answers`** — `application_id` FK, `question_id` FK, `answer`.

**`interviews`** — `id`, `application_id` FK, `company_id` FK, `scheduled_at`, `duration_min`, `mode` (`onsite`,`phone`,`video`), `location_or_link`, `status` (`proposed`,`confirmed`,`declined`,`completed`,`cancelled`), `created_by` FK.

#### Notifications and audit

**`notifications`**

| Field | Notes |
|-------|-------|
| `id` PK, `user_id` **FK → users.id** | Recipient. |
| `type` | e.g. `application.status_changed`. |
| `title_key`, `body_key`, `params` jsonb | Translatable via keys, not stored text. |
| `entity_type`, `entity_id` | Link target. |
| `channel` enum(`in_app`,`email`) | |
| `read_at`, `sent_at`, `failed_at`, `created_at` | |

**`notification_preferences`** — `user_id` FK, `type`, `in_app_enabled`, `email_enabled`; PK (`user_id`, `type`).

**`audit_logs`** — append-only.

| Field | Notes |
|-------|-------|
| `id` PK | |
| `actor_user_id` FK (nullable for system) | |
| `company_id` FK nullable | Tenant context. |
| `action` | e.g. `company.verified`, `job.published`, `member.role_changed`. |
| `entity_type`, `entity_id` | |
| `before`, `after` jsonb | Redacted of secrets. |
| `ip_address`, `user_agent`, `created_at` | |

### 9.3 Relationships and cardinality summary

| Relationship | Cardinality | Implemented by |
|--------------|-------------|----------------|
| User ↔ Candidate profile | 1 : 0..1 | `candidate_profiles.user_id` (PK+FK) |
| User ↔ Company (membership) | M : N | `company_members` |
| Company ↔ Company portal | 1 : 1 | `company_portals.company_id` unique |
| Company ↔ Jobs | 1 : N | `jobs.company_id` |
| Job ↔ Applications | 1 : N | `applications.job_id` |
| Candidate ↔ Applications | 1 : N | `applications.candidate_id` |
| Candidate ↔ Job (application) | M : N, at most one per pair | unique (`job_id`,`candidate_id`) |
| Candidate ↔ Resumes | 1 : N | `resumes.candidate_id` |
| Candidate ↔ Skills | M : N | `candidate_skills` |
| Job ↔ Skills | M : N | `job_skills` |
| Candidate ↔ Saved jobs ↔ Job | M : N | `saved_jobs` |
| Application ↔ Status history | 1 : N | `application_status_history.application_id` |
| Application ↔ Interviews | 1 : N | `interviews.application_id` |
| Wilaya ↔ Jobs / Companies / Candidates | 1 : N each | `wilaya_id` FKs |
| Category ↔ Jobs | 1 : N | `jobs.category_id` |
| User ↔ Notifications | 1 : N | `notifications.user_id` |

### 9.4 Key indexes and constraints (🔵 Proposed)

- `companies(slug)` unique (case-insensitive, e.g., on `lower(slug)`).
- `jobs(company_id, status, published_at DESC)` for portal listings.
- `jobs(status, expires_at)` for the expiry worker.
- Full-text index on `jobs(title, description)` (language-aware strategy for Arabic/French is `[TO BE DEFINED]`).
- `applications(company_id, job_id, status_id)` for pipeline views.
- `applications(candidate_id, submitted_at DESC)` for candidate tracking.
- Unique (`job_id`, `candidate_id`) on `applications`.
- Composite FK or trigger ensuring `applications.company_id = jobs.company_id`.
- CHECK `salary_min_dzd <= salary_max_dzd`.
- CHECK `expires_at > published_at`.

---

## 10. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| CANDIDATE_PROFILES : "has profile"
    USERS ||--o{ COMPANY_MEMBERS : "belongs to"
    COMPANIES ||--o{ COMPANY_MEMBERS : "has members"
    COMPANIES ||--|| COMPANY_PORTALS : "has portal"
    COMPANIES ||--o{ COMPANY_VERIFICATION_DOCUMENTS : "submits"
    COMPANIES ||--o{ COMPANY_INVITATIONS : "sends"
    COMPANIES ||--o{ JOBS : "publishes"
    COMPANIES ||--o{ APPLICATIONS : "receives"
    WILAYAS ||--o{ COMPANIES : "located in"
    WILAYAS ||--o{ JOBS : "job location"
    WILAYAS ||--o{ CANDIDATE_PROFILES : "resides in"
    INDUSTRIES ||--o{ COMPANIES : "classifies"
    JOB_CATEGORIES ||--o{ JOBS : "categorizes"
    CONTRACT_TYPES ||--o{ JOBS : "defines contract"
    JOBS ||--o{ APPLICATIONS : "receives"
    JOBS ||--o{ JOB_SKILLS : "requires"
    SKILLS ||--o{ JOB_SKILLS : "required by"
    SKILLS ||--o{ CANDIDATE_SKILLS : "possessed as"
    CANDIDATE_PROFILES ||--o{ CANDIDATE_SKILLS : "declares"
    CANDIDATE_PROFILES ||--o{ CANDIDATE_EDUCATION : "has"
    CANDIDATE_PROFILES ||--o{ CANDIDATE_EXPERIENCES : "has"
    CANDIDATE_PROFILES ||--o{ RESUMES : "uploads"
    CANDIDATE_PROFILES ||--o{ APPLICATIONS : "submits"
    CANDIDATE_PROFILES ||--o{ SAVED_JOBS : "saves"
    JOBS ||--o{ SAVED_JOBS : "saved in"
    RESUMES ||--o{ APPLICATIONS : "used in"
    FILES ||--o| RESUMES : "stores"
    APPLICATION_STATUSES ||--o{ APPLICATIONS : "current status"
    APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : "tracks"
    APPLICATIONS ||--o{ APPLICATION_NOTES : "has notes"
    APPLICATIONS ||--o{ INTERVIEWS : "schedules"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "performs"
    USERS ||--o{ REFRESH_TOKENS : "owns"

    USERS {
        uuid id PK
        string email UK
        string password_hash
        string platform_role
        string status
        string preferred_language
    }
    COMPANIES {
        uuid id PK
        string legal_name
        string slug UK
        string verification_status
        int wilaya_id FK
        int industry_id FK
    }
    COMPANY_MEMBERS {
        uuid id PK
        uuid company_id FK
        uuid user_id FK
        string company_role
        string status
    }
    COMPANY_PORTALS {
        uuid id PK
        uuid company_id FK
        boolean is_published
        string primary_color
        string layout_variant
        string default_language
    }
    CANDIDATE_PROFILES {
        uuid user_id PK
        int wilaya_id FK
        string headline
        int years_experience
    }
    RESUMES {
        uuid id PK
        uuid candidate_id FK
        uuid file_id FK
        boolean is_default
    }
    FILES {
        uuid id PK
        string purpose
        string storage_key
        string mime_type
        int size_bytes
    }
    JOBS {
        uuid id PK
        uuid company_id FK
        string title
        string slug
        int category_id FK
        int wilaya_id FK
        string status
        datetime expires_at
    }
    APPLICATIONS {
        uuid id PK
        uuid job_id FK
        uuid company_id FK
        uuid candidate_id FK
        uuid resume_id FK
        int status_id FK
        datetime submitted_at
    }
    APPLICATION_STATUSES {
        int id PK
        string code UK
        boolean is_terminal
    }
    APPLICATION_STATUS_HISTORY {
        uuid id PK
        uuid application_id FK
        int from_status_id FK
        int to_status_id FK
        uuid changed_by FK
        datetime created_at
    }
    APPLICATION_NOTES {
        uuid id PK
        uuid application_id FK
        uuid author_id FK
        string body
    }
    INTERVIEWS {
        uuid id PK
        uuid application_id FK
        datetime scheduled_at
        string mode
        string status
    }
    WILAYAS {
        int id PK
        string code UK
        string name_ar
        string name_fr
        string name_en
    }
    INDUSTRIES {
        int id PK
        string name_en
    }
    JOB_CATEGORIES {
        int id PK
        int parent_id FK
        string slug UK
        string name_en
    }
    CONTRACT_TYPES {
        int id PK
        string code UK
    }
    SKILLS {
        int id PK
        string slug UK
        string name_en
    }
    JOB_SKILLS {
        uuid job_id FK
        int skill_id FK
        boolean is_required
    }
    CANDIDATE_SKILLS {
        uuid candidate_id FK
        int skill_id FK
        string level
    }
    CANDIDATE_EDUCATION {
        uuid id PK
        uuid candidate_id FK
        string institution
    }
    CANDIDATE_EXPERIENCES {
        uuid id PK
        uuid candidate_id FK
        string title
    }
    SAVED_JOBS {
        uuid candidate_id FK
        uuid job_id FK
        datetime created_at
    }
    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        string type
        string channel
        datetime read_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid actor_user_id FK
        uuid company_id FK
        string action
        string entity_type
        datetime created_at
    }
    COMPANY_VERIFICATION_DOCUMENTS {
        uuid id PK
        uuid company_id FK
        string document_type
        string review_status
    }
    COMPANY_INVITATIONS {
        uuid id PK
        uuid company_id FK
        string email
        string company_role
    }
    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        string token_hash
        datetime expires_at
    }
```

---

## 11. Multi-Tenant Architecture

> The **tenant** is a **company**. This section is the most security-critical part of the design.

### 11.1 Tenancy model

| Model | Description | Pros | Cons | Decision |
|-------|-------------|------|------|----------|
| Database per tenant | Separate DB per company | Strongest isolation | Costly, hard migrations, overkill for many small companies | ❌ Not proposed |
| Schema per tenant | Separate schema per company | Good isolation | Complex migrations, connection management | ❌ Not proposed |
| **Shared database, shared schema, `company_id` discriminator** | All tenants in the same tables | Simple, cheap, scalable for many small tenants | Isolation depends on discipline and enforcement | ✅ **Proposed** |

The expected tenant profile (many SMEs, small data volumes) fits the shared-schema model. Because isolation then depends on **code and database enforcement**, multiple defensive layers are proposed.

### 11.2 Tenant identification

A request is tied to a tenant in one of two ways:

| Context | How the tenant is determined |
|---------|------------------------------|
| **Public portal request** | From the **slug** in the URL (`/c/:slug`), or from the host (`slug.dz-recruit.example`) → resolved to `company_id` through a lookup (cached). 🟡 path-based / 🔵 subdomain / 🟣 custom domain. |
| **Authenticated company request** | From the **authenticated user's company membership**, **never** from a `company_id` supplied by the client. If a user belongs to several companies, an explicit **"active company"** is selected (e.g., header `X-Company-Id` or token claim) and the server **verifies the membership** of that user in that company on every request. |

> **Rule:** the client may *suggest* a tenant, but the server always *verifies* it against the authenticated identity. A `company_id` in a request body is ignored or validated, never trusted.

### 11.3 Data isolation layers (defense in depth)

| Layer | Mechanism | Status |
|-------|-----------|--------|
| **1. Request context** | Middleware resolves the tenant context (`req.tenant = { companyId, role }`) after authentication. | 🟡 Planned |
| **2. Authorization policies** | Every company-scoped route checks `member.companyId === resource.companyId` and the required role. | 🟡 Planned |
| **3. Scoped data access** | The repository layer **requires** a tenant context for tenant-owned tables; queries always include `WHERE company_id = :tenant`. Repositories for tenant tables have no "unscoped" methods by default. | 🟡 Planned |
| **4. Resource lookup by (id, company_id)** | Fetch `applications` by `id AND company_id`, so a guessed ID from another tenant returns **404**. | 🟡 Planned |
| **5. Database-level enforcement** | PostgreSQL **Row-Level Security (RLS)** with a per-transaction setting (e.g., `SET LOCAL app.current_company_id = '…'`) and policies on tenant tables. | 🔵 Proposed (stronger; recommended if feasible) |
| **6. Referential integrity** | Composite foreign keys (`(job_id, company_id)` → `jobs(id, company_id)`) so an application cannot reference a job of another tenant. | 🔵 Proposed |
| **7. Non-guessable identifiers** | UUIDs for tenant-owned entities. | 🟡 Planned |
| **8. File isolation** | Object keys prefixed by tenant (`companies/{companyId}/…`); downloads only through authorized, short-lived signed URLs. | 🟡 Planned |
| **9. Automated tests** | Cross-tenant access tests in CI (see [Section 32](#32-testing-strategy)). | 🟡 Planned |
| **10. Audit logging** | Sensitive and cross-boundary operations logged with `company_id`. | 🟡 Planned |

### 11.4 Company ownership

- `companies` has exactly one **owner** (`company_members.company_role = 'owner'`).
- Every tenant-owned row (`jobs`, `applications`, `application_notes`, `interviews`, `files` for company purposes, etc.) carries `company_id`.
- Ownership transfer is an explicit, audited operation requiring the current owner's confirmation.
- Deleting a user does not delete the company; membership is deactivated.

### 11.5 Authorization in a tenant context

Two checks must **both** pass for any company-scoped operation:

1. **Membership/role check:** Is the user an active member of this company with a sufficient role?
2. **Resource ownership check:** Does the target resource belong to *that* company?

```text
allow(user, action, resource) :=
     user.status == active
 AND membership(user, resource.companyId).status == active
 AND role_permits(membership.role, action)
 AND (action != publish_job OR company.verification_status == verified)
```

### 11.6 Preventing cross-tenant access

| Attack | Mitigation |
|--------|------------|
| **IDOR** — change an ID in the URL to access another company's application | Resource fetch scoped by `company_id`; return **404** (not 403) to avoid leaking existence; UUIDs. |
| **Mass assignment** — send `company_id` in a request body to write into another tenant | DTO whitelisting; `company_id` is set server-side from context only. |
| **Query without tenant filter** (developer error) | Repository base class demands tenant context; RLS as a safety net; cross-tenant tests in CI. |
| **Cache poisoning / leakage** | Cache keys include tenant ID; authenticated responses are never cached publicly. |
| **File URL guessing** | Private storage; signed URLs with short expiry; no predictable public paths for CVs. |
| **Search leakage** | Search indexes/filters apply tenant scoping for company-internal searches; public search only indexes public data. |
| **Slug takeover** | Reserved slugs; slug history prevents re-registration of an old slug for a grace period. |

### 11.7 Public company portals and exposed data

Public portal endpoints return only an explicit **public projection**:

| Exposed publicly | Never exposed publicly |
|------------------|------------------------|
| Company display name, logo, cover, colors, tagline, intro, public contact info | Legal registration documents and identifiers (unless the company opts in) |
| Published, non-expired jobs, job content | Draft/closed/archived jobs, moderation notes |
| Verified badge | Number of applicants, candidate data, internal notes |
| Public social links | Team members, private contact emails, audit data |

Implementation approach (🔵): dedicated **public DTO/serializer classes** and a dedicated **public API namespace** (`/api/public/...`), so private fields cannot leak because a serializer "forgot" to hide them. Public endpoints are rate-limited and cacheable.

### 11.8 Platform Admin vs tenant boundary

- Platform admins operate **outside** tenant scope with dedicated admin endpoints (`/api/admin/...`).
- Access to tenant private data (applications) by admins is **not part of normal operations** and, if ever required, must be explicit and audited. ⚠️ Compliance with data protection rules should be verified.

### 11.9 Database design considerations

- Index every tenant-owned table with `company_id` as the **leading column** in common composite indexes.
- Add `company_id` to junction/child tables that are queried independently (`application_notes`, `interviews`, `application_status_history`) to simplify scoping and RLS.
- Per-tenant **quotas** (jobs, storage) prevent noisy-neighbor problems (🔵).
- Backups are platform-wide; per-tenant **export** and **deletion** procedures should exist for account closure (🔵).
- Migrations are applied once for all tenants (a benefit of the shared-schema model).

---
## 12. Authentication and Authorization

> All mechanisms in this section are **🔵 Proposed** designs unless the team marks them implemented in [Project Status](#39-project-status).

### 12.1 Registration

| Account type | Flow |
|--------------|------|
| **Candidate** | Email + password (+ name, optional phone) → account created as `pending` → verification email → `active` after confirmation. |
| **Company** | Company owner registers (user account + company in **one transaction**) → email verification → company created with `verification_status = unverified` → owner submits documents → `pending` → admin decision. |
| **Company member** | Invited by email → invitation token → user sets password (or links existing account) → membership becomes `active`. |
| **Platform admin** | Created through a **seed/CLI command**, never through public registration. |

Validation: email format, password policy (minimum length, breached-password check recommended 🔵), Algerian phone format when provided.

### 12.2 Login

1. Client sends email + password.
2. Server looks up user (constant-time comparison paths to reduce user-enumeration timing differences), verifies the password hash, checks `status = active` and `email_verified_at`.
3. Server issues credentials (see 12.4) and records `last_login_at`.
4. Generic error message on failure ("invalid email or password").
5. Rate limiting and temporary lockout/backoff after repeated failures.

### 12.3 Password hashing

- Use a modern, slow, salted password hashing algorithm: **Argon2id** (preferred) or **bcrypt** with an adequate cost factor. `[TO BE DEFINED: final choice and parameters]`
- Never store or log plaintext passwords; never use fast hashes (MD5, SHA-1, plain SHA-256) for passwords.
- Rehash transparently on login if parameters are upgraded.

### 12.4 Sessions vs JWT

| Option | Description | Trade-offs |
|--------|-------------|-----------|
| **A. Short-lived access JWT + rotating refresh token in `HttpOnly`, `Secure`, `SameSite` cookie** *(proposed)* | Access token (e.g., 10–15 min) used for API calls; refresh token stored hashed in DB, rotated on use, revocable. | Stateless API; revocation via refresh token table; needs CSRF consideration for the refresh endpoint. |
| **B. Server-side sessions** (opaque session ID in `HttpOnly` cookie, session in Redis/DB) | Classic and simple; easy revocation. | Requires shared session store; CSRF protection essential. |

`[TO BE DEFINED: A or B]`. Either way: tokens never in `localStorage` if avoidable (XSS exposure), cookies flagged `HttpOnly; Secure; SameSite=Lax/Strict`, refresh rotation with reuse detection, logout revokes the refresh token/session.

**Token claims (if JWT):** `sub` (user id), `role` (platform role), `iat`, `exp`, optionally `cid`/memberships. **Important:** company role is **re-checked from the database** (or short-lived cache) for sensitive operations, so that removing a member takes effect quickly rather than waiting for token expiry.

### 12.5 Role-Based Access Control (RBAC)

Two levels:

| Level | Roles | Stored in |
|-------|-------|-----------|
| **Platform** | `candidate`, `company_member`, `platform_admin` | `users.platform_role` |
| **Company** | `owner`, `admin`, `recruiter` | `company_members.company_role` |

### 12.6 Permissions

Permissions are named capabilities mapped to roles (static mapping in code or a `permissions` table; `[TO BE DEFINED]`).

| Permission | Recruiter | Admin | Owner |
|-----------|:---------:|:-----:|:-----:|
| `job:create`, `job:update`, `job:publish` | ✔ (publish: policy-dependent ⚠️) | ✔ | ✔ |
| `job:delete` | ✘ | ✔ | ✔ |
| `application:read`, `application:update_status`, `application:note` | ✔ | ✔ | ✔ |
| `interview:schedule` | ✔ | ✔ | ✔ |
| `portal:update`, `company:update` | ✘ | ✔ | ✔ |
| `member:invite`, `member:update_role`, `member:remove` | ✘ | ✔ (not owner) | ✔ |
| `company:transfer_ownership`, `company:close` | ✘ | ✘ | ✔ |
| `analytics:read` | limited | ✔ | ✔ |

Platform admin permissions: `company:verify`, `company:suspend`, `user:suspend`, `job:moderate`, `reference:manage`, `stats:read`, `audit:read`, `config:update`.

### 12.7 Company-level access control

Every company-scoped route uses a pipeline:

```text
authenticate → resolveTenant (verify membership) → requirePermission(permission) → loadResource scoped by company_id → handler
```

### 12.8 Authorization rule examples

| # | Rule | Enforcement point |
|---|------|-------------------|
| R1 | A candidate may read an application only if `application.candidate_id == user.id`. | Application service/policy |
| R2 | A company member may read an application only if `application.company_id` equals an active membership company of that user **and** the role has `application:read`. | Policy + scoped repository |
| R3 | `POST /api/jobs/:id/publish` requires `job:publish` **and** `company.verification_status = verified`. | Service (business rule) |
| R4 | Only the company **owner** can change the owner role. | Service |
| R5 | A recruiter cannot edit `company_portals` (branding). | Permission check |
| R6 | A user cannot demote or remove themselves if they are the only owner. | Service |
| R7 | Only `platform_admin` can call `/api/admin/*`. | Router-level guard |
| R8 | CV download requires being the CV owner, or a member of a company that has an application referencing that CV. | File service + signed URL generation |
| R9 | A candidate can withdraw only their own application and only if its status is non-terminal. | Service (state machine) |
| R10 | Status changes must follow the allowed transitions in [Section 29](#29-application-status-lifecycle). | State machine |

### 12.9 Admin access

- Admin accounts are created out-of-band, with **mandatory strong passwords** and **recommended multi-factor authentication (MFA)** 🔵.
- Admin routes are separated (`/api/admin`), with stricter rate limits and full audit logging.
- Admin impersonation of users is **not proposed**.

---

## 13. Job Application Workflow

### 13.1 Narrative

1. **Discovery** — the candidate finds a job from the central marketplace, a company portal, or a shared link.
2. **View** — the candidate opens the job detail page (public).
3. **Apply** — the candidate clicks *Apply*. If not logged in, they log in/register and return to the job.
4. **Validation** — the system checks: job is `published` and not expired/closed; company is verified and not suspended; candidate has not already applied; selected CV belongs to the candidate; file still valid.
5. **Application created** — status `applied`; initial history entry; CV reference snapshotted.
6. **Company notified** — recruiters of that company receive an in-app (and optionally email) notification.
7. **Review** — recruiter opens the application, reads the profile/CV, adds internal notes.
8. **Status changes** — recruiter moves the application along the pipeline; each change is validated, stored in history, and audited.
9. **Candidate notified** — the candidate receives a notification for each relevant change and can view the status timeline.
10. **Closure** — the application ends as `accepted`, `rejected`, or `withdrawn`.

### 13.2 Sequence diagram

```mermaid
sequenceDiagram
    autonumber
    actor Cand as Candidate
    participant FE as Frontend
    participant API as API Layer
    participant AS as Application Service
    participant DB as Database
    participant FS as File Storage
    participant NS as Notification Service
    actor Rec as Recruiter

    Cand->>FE: Open job page and click Apply
    FE->>API: POST /api/jobs/:id/apply with resumeId and coverLetter
    API->>API: Authenticate and validate input
    API->>AS: applyToJob(candidateId, jobId, payload)
    AS->>DB: Load job and company
    AS->>AS: Check job published, not expired, company verified
    AS->>DB: Check no existing application for job and candidate
    AS->>DB: Verify resume belongs to candidate
    AS->>FS: Copy or reference CV snapshot
    AS->>DB: Insert application with status applied
    AS->>DB: Insert status history entry
    AS->>NS: Emit ApplicationSubmitted event
    AS-->>API: Application created
    API-->>FE: 201 Created with application summary
    FE-->>Cand: Confirmation shown
    NS->>DB: Create notification for company recruiters
    NS-->>Rec: In-app and email notification
    Rec->>FE: Open application
    FE->>API: GET /api/applications/:id
    API->>AS: getApplication scoped by company
    AS-->>API: Application with candidate profile
    API-->>FE: 200 OK
    Rec->>FE: Change status to Shortlisted
    FE->>API: PATCH /api/applications/:id/status
    API->>AS: changeStatus with transition validation
    AS->>DB: Update status and insert history
    AS->>NS: Emit ApplicationStatusChanged event
    NS->>DB: Create notification for candidate
    NS-->>Cand: In-app and email notification
```

### 13.3 Status overview

`Applied → Under Review → Shortlisted → Interview → Accepted / Rejected` (plus `Withdrawn` by the candidate). Full transition rules are in [Section 29](#29-application-status-lifecycle).

---

## 14. Company Portal Workflow

```mermaid
flowchart TD
    A["Company owner registers"] --> B["Email verified"]
    B --> C["Submit company profile and verification documents"]
    C --> D{"Platform admin review"}
    D -- "More information needed" --> C
    D -- "Rejected" --> E["Company notified with reason - may resubmit"]
    D -- "Approved" --> F["Company status: verified"]
    F --> G["Complete company profile"]
    G --> H["Customize branding: logo, colors, description, contacts"]
    H --> I["Preview portal"]
    I --> J["Create job offer as draft"]
    J --> K["Publish job"]
    K --> L["Publish portal - unique slug URL becomes public"]
    L --> M["Share or embed portal link on official website"]
    M --> N["Candidates browse portal and apply"]
    N --> O["Recruiters manage applications in dashboard"]
    O --> K
```

### 14.1 Step details

| Step | Description | Notes |
|------|-------------|-------|
| 1. Registration | Owner account + company record created. | Company is `unverified`; portal not public. |
| 2. Verification | Admin reviews documents and company legitimacy. | ⚠️ The exact documents to request (commercial register, tax IDs, etc.) must be verified. |
| 3. Company profile | Company completes profile fields. | |
| 4. Branding | Logo, colors, tagline, sections. | Live **preview** before publishing. |
| 5. Job creation | Job saved as `draft`. | Drafts are never public. |
| 6. Job publication | Allowed only for verified companies. | `published_at` set; expiry date required (🔵). |
| 7. Portal generation | Slug assigned; portal `is_published` toggled by the company. | Reachable at `/c/:slug`. |
| 8. Sharing | Link, QR code, iframe snippet. | See [Section 5.8](#58-sharing-and-embedding-the-portal-in-an-external-website). |
| 9. Applications | Candidates apply. | |
| 10. Management | Pipeline, notes, interviews, decisions. | |

> **Design choice (🔵):** the portal and slug can be **configured before verification** (private preview for company members), but become **publicly reachable only after verification**. This lets companies prepare while waiting for approval. This is listed in [Section 38](#38-assumptions--open-questions).

---

## 15. API Architecture

### 15.1 Conventions (🔵 Proposed)

- Base path: `/api` (versioning options: `/api/v1`). `[TO BE DEFINED]`
- JSON request/response; `Content-Type: application/json` (multipart for uploads).
- Authentication: `Authorization: Bearer <access_token>` or session cookie (depending on [Section 12.4](#124-sessions-vs-jwt)).
- IDs are UUIDs; timestamps in ISO-8601 UTC.
- Pagination: `?page=1&limit=20` → `{ data: [...], meta: { page, limit, total } }`.
- Errors use a consistent envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "field": "email", "message": "Invalid email" }],
    "requestId": "b6f1…"
  }
}
```

| HTTP status | Usage |
|-------------|-------|
| 200 / 201 / 204 | Success / Created / No content |
| 400 / 422 | Malformed request / validation error |
| 401 | Not authenticated |
| 403 | Authenticated but not permitted |
| 404 | Not found **or not visible to the caller** (used to avoid leaking cross-tenant existence) |
| 409 | Conflict (e.g., duplicate application, duplicate slug) |
| 429 | Rate limit exceeded |
| 5xx | Server error |

**Role legend:** `Public` = unauthenticated · `Cand` = candidate · `Rec` = recruiter+ · `Adm` = company admin+ · `Own` = company owner · `PA` = platform admin.

### 15.2 Authentication endpoints

| Method | Endpoint | Purpose | Role |
|--------|----------|---------|------|
| POST | `/api/auth/register` | Register a candidate account | Public |
| POST | `/api/auth/register-company` | Register company owner + company | Public |
| POST | `/api/auth/login` | Log in | Public |
| POST | `/api/auth/refresh` | Rotate refresh token / get new access token | Public (valid refresh credential) |
| POST | `/api/auth/logout` | Revoke refresh token/session | Authenticated |
| POST | `/api/auth/verify-email` | Confirm email with token | Public |
| POST | `/api/auth/forgot-password` | Send password reset email | Public |
| POST | `/api/auth/reset-password` | Reset password with token | Public |
| GET | `/api/auth/me` | Current user, role, memberships | Authenticated |
| POST | `/api/auth/invitations/accept` | Accept company invitation | Public (valid token) |

**`POST /api/auth/register`**

Request:
```json
{
  "email": "amina@example.dz",
  "password": "********",
  "firstName": "Amina",
  "lastName": "Benali",
  "phone": "+213550123456",
  "preferredLanguage": "fr"
}
```
Response `201`:
```json
{ "data": { "id": "uuid", "email": "amina@example.dz", "status": "pending" } }
```
Errors: `409` email already used, `422` validation. Rate-limited. Authorization: none.

**`POST /api/auth/login`**

Request: `{ "email": "…", "password": "…" }`
Response `200`: `{ "data": { "accessToken": "…", "user": { "id": "…", "platformRole": "candidate" } } }` (refresh token set as `HttpOnly` cookie if option A).
Errors: `401` generic invalid credentials; `403` account suspended/not verified; `429` too many attempts.

### 15.3 Public endpoints (no authentication)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/jobs` | Search/list published, non-expired jobs across platform |
| GET | `/api/jobs/:id` | Public job details |
| GET | `/api/public/portals/:slug` | Public portal data (branding + public company info) |
| GET | `/api/public/portals/:slug/jobs` | Published jobs of this company (filterable) |
| GET | `/api/public/portals/:slug/jobs/:jobSlug` | One job within a portal |
| GET | `/api/reference/wilayas` | List wilayas |
| GET | `/api/reference/categories` | List job categories |
| GET | `/api/reference/skills` | List skills (searchable) |
| GET | `/api/reference/contract-types` | List contract types |

**`GET /api/jobs`** — Query: `q`, `wilayaId`, `categoryId`, `contractTypeId`, `workMode`, `experienceLevel`, `salaryMin`, `salaryMax`, `companySlug`, `postedWithin`, `sort` (`newest`|`relevance`), `page`, `limit`.
Response `200`:
```json
{
  "data": [{
    "id": "uuid",
    "title": "Développeur Full-Stack",
    "company": { "name": "Acme DZ", "slug": "acme-dz", "logoUrl": "…", "verified": true },
    "wilaya": { "id": 16, "name": "Alger" },
    "contractType": "CDI",
    "workMode": "hybrid",
    "salary": { "min": 120000, "max": 180000, "currency": "DZD" },
    "publishedAt": "2026-05-01T09:00:00Z",
    "expiresAt": "2026-06-01T23:59:59Z"
  }],
  "meta": { "page": 1, "limit": 20, "total": 134 }
}
```
Authorization: none; only `published` + non-expired + verified-company jobs returned.

**`GET /api/public/portals/:slug`** — Response `200`:
```json
{
  "data": {
    "company": { "name": "Acme DZ", "verified": true, "website": "https://www.acme.dz", "publicEmail": "jobs@acme.dz" },
    "branding": {
      "logoUrl": "…", "coverUrl": "…",
      "primaryColor": "#0B6E4F", "secondaryColor": "#F2A900",
      "tagline": "…", "layoutVariant": "cards", "defaultLanguage": "fr"
    },
    "sections": { "about": true, "benefits": true, "contact": true },
    "about": "…"
  }
}
```
Returns `404` if the company is unverified/suspended or the portal is unpublished. **Only public projection fields.**

### 15.4 Candidate endpoints

| Method | Endpoint | Purpose | Role |
|--------|----------|---------|------|
| GET | `/api/candidate/profile` | Get own profile | Cand |
| PUT | `/api/candidate/profile` | Update own profile | Cand |
| POST/PUT/DELETE | `/api/candidate/education[/:id]` | Manage education entries | Cand |
| POST/PUT/DELETE | `/api/candidate/experiences[/:id]` | Manage experience entries | Cand |
| PUT | `/api/candidate/skills` | Replace own skills list | Cand |
| GET | `/api/candidate/resumes` | List own CVs | Cand |
| POST | `/api/candidate/resumes` | Upload CV (multipart) | Cand |
| PATCH | `/api/candidate/resumes/:id` | Rename / set default | Cand |
| DELETE | `/api/candidate/resumes/:id` | Delete CV | Cand |
| POST | `/api/jobs/:id/apply` | Apply to a job | Cand |
| GET | `/api/candidate/applications` | List own applications | Cand |
| GET | `/api/candidate/applications/:id` | Details + status timeline | Cand (own) |
| POST | `/api/candidate/applications/:id/withdraw` | Withdraw application | Cand (own) |
| GET/POST/DELETE | `/api/candidate/saved-jobs[/:jobId]` | Manage saved jobs | Cand |
| GET | `/api/notifications` | List own notifications | Authenticated |
| PATCH | `/api/notifications/:id/read` | Mark as read | Authenticated (own) |
| POST | `/api/notifications/read-all` | Mark all as read | Authenticated |

**`POST /api/jobs/:id/apply`**

- **Purpose:** submit an application.
- **Required role:** `candidate`.
- **Authorization:** authenticated candidate; job must be `published`, not expired, company `verified`; no existing application; `resumeId` must belong to caller.
- **Request:**
```json
{
  "resumeId": "uuid",
  "coverLetter": "Optional text…",
  "answers": [{ "questionId": "uuid", "answer": "…" }]
}
```
- **Response `201`:**
```json
{
  "data": {
    "id": "uuid",
    "jobId": "uuid",
    "company": { "name": "Acme DZ" },
    "status": "applied",
    "submittedAt": "2026-05-10T10:12:00Z"
  }
}
```
- **Errors:** `404` job not found/not open, `409` already applied, `422` invalid resume/answers, `403` not a candidate.

### 15.5 Company endpoints

| Method | Endpoint | Purpose | Role |
|--------|----------|---------|------|
| GET | `/api/company` | Get own (active) company | Rec |
| PUT | `/api/company` | Update company profile | Adm |
| POST | `/api/company/verification-documents` | Upload verification document | Adm |
| GET | `/api/company/members` | List members | Adm |
| POST | `/api/company/members/invite` | Invite a member | Adm |
| PATCH | `/api/company/members/:id` | Change role / deactivate | Adm (owner role: Own) |
| DELETE | `/api/company/invitations/:id` | Revoke invitation | Adm |
| GET | `/api/company/dashboard` | Dashboard statistics | Rec (limited) / Adm |
| **Jobs** | | | |
| GET | `/api/company/jobs` | List own jobs (all statuses) | Rec |
| POST | `/api/jobs` | Create job (draft) | Rec |
| GET | `/api/company/jobs/:id` | Get own job (incl. draft) | Rec |
| PUT | `/api/jobs/:id` | Update job | Rec |
| POST | `/api/jobs/:id/publish` | Publish job | Rec (policy) |
| POST | `/api/jobs/:id/close` | Close job | Rec |
| DELETE | `/api/jobs/:id` | Delete (soft) job | Adm |
| **Applications** | | | |
| GET | `/api/applications` | List applications of the company (filter by job, status) | Rec |
| GET | `/api/applications/:id` | Application details + candidate profile | Rec |
| PATCH | `/api/applications/:id/status` | Change status | Rec |
| POST | `/api/applications/:id/notes` | Add internal note | Rec |
| POST | `/api/applications/:id/interviews` | Schedule interview | Rec |
| GET | `/api/applications/:id/resume` | Get short-lived signed URL for CV | Rec |

**`POST /api/jobs`**

- **Purpose:** create a job draft.
- **Role:** recruiter, admin, or owner of the active company.
- **Authorization:** membership in company; `company_id` taken from context (any `companyId` in body is ignored).
- **Request:**
```json
{
  "title": "Comptable",
  "description": "…",
  "requirements": "…",
  "categoryId": 12,
  "contractTypeId": 1,
  "wilayaId": 31,
  "workMode": "onsite",
  "experienceLevel": "junior",
  "salaryMin": 60000,
  "salaryMax": 80000,
  "salaryVisible": true,
  "skills": [{ "skillId": 5, "isRequired": true }],
  "expiresAt": "2026-07-01T23:59:59Z"
}
```
- **Response `201`:** the job with `status: "draft"`.

**`POST /api/jobs/:id/publish`** — Errors: `403` company not verified (`COMPANY_NOT_VERIFIED`), `404` job not in tenant, `422` missing required fields or invalid expiry.

**`GET /api/applications`** — Query: `jobId`, `status`, `q`, `page`, `limit`, `sort`. Always filtered by active `company_id`. Response is a paginated list of application summaries (candidate name, headline, job title, status, submittedAt, rating).

**`PATCH /api/applications/:id/status`**

- **Purpose:** move an application along the pipeline.
- **Role:** recruiter/admin/owner of the owning company.
- **Authorization:** application must belong to the caller's company; transition must be allowed.
- **Request:**
```json
{ "status": "shortlisted", "note": "Strong profile, move to interview round." }
```
- **Response `200`:**
```json
{
  "data": {
    "id": "uuid",
    "previousStatus": "under_review",
    "status": "shortlisted",
    "updatedAt": "2026-05-12T08:00:00Z"
  }
}
```
- **Errors:** `404` not found in tenant, `409` `INVALID_TRANSITION`, `422` unknown status.

### 15.6 Portal (company-side configuration) endpoints

| Method | Endpoint | Purpose | Role |
|--------|----------|---------|------|
| GET | `/api/company/portal` | Get portal configuration (incl. draft state) | Adm |
| PUT | `/api/company/portal` | Update branding, texts, layout, sections | Adm |
| POST | `/api/company/portal/logo` | Upload logo (multipart) | Adm |
| POST | `/api/company/portal/cover` | Upload cover (multipart) | Adm |
| PUT | `/api/company/portal/slug` | Change slug (validated, history kept) | Adm |
| GET | `/api/company/portal/slug-availability?slug=…` | Check slug availability | Adm |
| POST | `/api/company/portal/publish` | Publish portal | Adm |
| POST | `/api/company/portal/unpublish` | Unpublish portal | Adm |
| GET | `/api/company/portal/embed` | Get link, QR, iframe snippet | Adm |
| PUT | `/api/company/portal/embed-origins` | Set allowed embedding origins | Adm |

**`PUT /api/company/portal`**

Request:
```json
{
  "primaryColor": "#0B6E4F",
  "secondaryColor": "#F2A900",
  "tagline": "Join our team",
  "introText": "…",
  "layoutVariant": "cards",
  "defaultLanguage": "fr",
  "sections": { "about": true, "benefits": true, "contact": true },
  "socialLinks": { "linkedin": "https://…", "facebook": "https://…" }
}
```
Response `200`: updated portal config. Errors: `422` invalid hex color / insufficient contrast / text too long. Authorization: company admin or owner of active company.

### 15.7 Administrator endpoints

| Method | Endpoint | Purpose | Role |
|--------|----------|---------|------|
| GET | `/api/admin/companies` | List/filter companies (status, wilaya, search) | PA |
| GET | `/api/admin/companies/:id` | Company details + documents | PA |
| POST | `/api/admin/companies/:id/verify` | Approve verification | PA |
| POST | `/api/admin/companies/:id/reject` | Reject with reason | PA |
| POST | `/api/admin/companies/:id/suspend` | Suspend company (hides portal and jobs) | PA |
| GET | `/api/admin/users` | List/search users | PA |
| PATCH | `/api/admin/users/:id/status` | Suspend / reactivate user | PA |
| GET | `/api/admin/jobs` | List/moderate jobs (flagged first) | PA |
| POST | `/api/admin/jobs/:id/unpublish` | Remove job from public view with reason | PA |
| GET | `/api/admin/reports` | Abuse reports queue | PA |
| GET | `/api/admin/stats/overview` | Platform statistics | PA |
| GET/POST/PUT/DELETE | `/api/admin/reference/{categories,skills,wilayas,industries,contract-types}[/:id]` | Manage reference data | PA |
| GET | `/api/admin/audit-logs` | Search audit logs | PA |
| GET/PUT | `/api/admin/config` | Platform configuration | PA |

**`POST /api/admin/companies/:id/verify`** — Request: `{ "note": "Documents checked." }` · Response `200`: company with `verificationStatus: "verified"` · Side effects: audit log, notification/email to company owner, portal becomes publishable.

> Endpoints were kept to those necessary for the described features; no endpoint exists "just in case". The team should maintain an OpenAPI/Swagger specification as the single source of truth (🟡 Planned: `docs/api/openapi.yaml`).

---

## 16. Frontend Architecture

> `[FRONTEND TECHNOLOGY: TO BE DEFINED]`. 🔵 Proposed: a React-based framework with server-side rendering (e.g., Next.js) and TypeScript, because public company portals benefit from SSR for SEO and shareable link previews. The structure below is framework-agnostic in concept.

### 16.1 Application areas

| Area | Audience | Rendering |
|------|----------|-----------|
| **Public site** (home, job search, job details, company directory) | Everyone | SSR/ISR for SEO |
| **Company portals** (`/c/:slug/...`) | Everyone | SSR/ISR, themed by branding tokens |
| **Embed routes** (`/embed/c/:slug/...`) | External sites | SSR, minimal layout |
| **Candidate area** (`/candidate/...`) | Candidates | Client-side after auth |
| **Company dashboard** (`/company/...`) | Company members | Client-side after auth |
| **Admin dashboard** (`/admin/...`) | Platform admins | Client-side after auth |

### 16.2 Pages (proposed)

**Public:** `/`, `/jobs`, `/jobs/:id`, `/companies`, `/c/:slug`, `/c/:slug/jobs/:jobSlug`, `/login`, `/register`, `/register-company`, `/forgot-password`, `/reset-password`, `/verify-email`, `/accept-invitation`.

**Candidate:** `/candidate/profile`, `/candidate/resumes`, `/candidate/applications`, `/candidate/applications/:id`, `/candidate/saved-jobs`, `/candidate/notifications`, `/candidate/settings`.

**Company:** `/company/dashboard`, `/company/profile`, `/company/portal` (customization + preview), `/company/jobs`, `/company/jobs/new`, `/company/jobs/:id/edit`, `/company/applications`, `/company/applications/:id`, `/company/team`, `/company/settings`.

**Admin:** `/admin/dashboard`, `/admin/companies`, `/admin/companies/:id`, `/admin/users`, `/admin/jobs`, `/admin/reports`, `/admin/reference-data`, `/admin/audit-logs`, `/admin/config`.

### 16.3 Layouts

| Layout | Used by |
|--------|---------|
| `PublicLayout` | Home, job search, job details (platform header/footer) |
| `PortalLayout` | Company portals — applies the company theme and keeps a small platform attribution |
| `EmbedLayout` | Minimal chrome for iframe embedding |
| `AuthLayout` | Login/registration pages |
| `CandidateLayout` | Candidate area (sidebar/tabs) |
| `CompanyLayout` | Company dashboard (sidebar, company switcher if multi-company) |
| `AdminLayout` | Admin dashboard |

### 16.4 Components (examples)

- **Shared UI:** `Button`, `Input`, `Select`, `Modal`, `Table`, `Pagination`, `Toast`, `EmptyState`, `Skeleton`, `LanguageSwitcher`, `StatusBadge`, `FileUpload`.
- **Jobs:** `JobCard`, `JobList`, `JobFilters`, `JobDetails`, `JobForm`, `SalaryRange` (DZD formatting).
- **Applications:** `ApplyDialog`, `ApplicationTable`, `ApplicationPipelineBoard` (Kanban), `StatusTimeline`, `StatusChangeDialog`, `NotesPanel`, `InterviewScheduler`.
- **Portal:** `PortalHeader`, `PortalHero`, `PortalJobsSection`, `PortalAbout`, `PortalContact`, `BrandingForm`, `ColorPicker` (with contrast indicator), `PortalPreview`, `EmbedSnippet`.
- **Candidate:** `ProfileForm`, `ExperienceList`, `EducationList`, `SkillsSelector`, `ResumeManager`.
- **Admin:** `VerificationQueue`, `DocumentViewer`, `StatsCards`, `ReferenceDataEditor`.

### 16.5 Theming of company portals

Branding is applied through **CSS custom properties** set on the portal root element from validated data:

```css
.portal-root {
  --brand-primary: #0B6E4F;      /* from company_portals.primary_color */
  --brand-secondary: #F2A900;
  --brand-on-primary: #FFFFFF;   /* computed for contrast */
}
```
Colors are validated server-side (hex only) and never injected as raw CSS strings from user input.

### 16.6 Routing and protected routes

- Route groups per area; **guards** check authentication state and role and redirect to `/login?next=…` or an access-denied page.
- Guards are **UX only**; the backend is the authority.
- Company routes additionally require an **active company** context.
- Public portal routes resolve `slug` → portal data on the server; unknown/unpublished → 404 page.

### 16.7 State management

| Kind of state | Approach (🔵 Proposed) |
|---------------|------------------------|
| **Server state** (jobs, applications, profile) | A data-fetching/caching library (e.g., React Query/SWR style): caching, invalidation, retries. |
| **Auth state** | Small global store/context: current user, role, memberships, active company. |
| **UI state** | Local component state. |
| **Form state** | Form library + schema validation shared in spirit with backend rules. |

### 16.8 API communication

- A single typed **API client module** (base URL, auth header/cookies, error normalization, automatic token refresh once on `401`).
- API types generated from the OpenAPI spec where possible (🔵).
- Central error handling maps API error codes to user-facing translated messages.

### 16.9 Authentication state

- On app load, call `GET /api/auth/me` to hydrate the user.
- Access token kept in memory; refresh token in an `HttpOnly` cookie (if option A).
- On logout: call API, clear client caches and store.

### 16.10 Internationalization and RTL

- i18n library with translation files per language: `ar`, `fr`, `en`.
- `dir="rtl"` and `lang="ar"` set when Arabic is active; use CSS logical properties (`margin-inline-start`, etc.) so layouts mirror correctly.
- Dates, numbers, and currency formatted with locale APIs (DZD).
- User-generated content (job text) is displayed as written, with `dir="auto"` where appropriate.

### 16.11 Responsive design and accessibility

- Mobile-first layouts; breakpoints for phone, tablet, desktop (many Algerian users are mobile-first ⚠️ *assumption, verify with usage data*).
- Touch-friendly controls, lightweight pages, image optimization and lazy loading.
- WCAG-oriented practices: semantic HTML, labels, keyboard navigation, focus states, contrast checks (also enforced on company colors).

### 16.12 Suggested folder structure

```text
frontend/
├── public/                     # static assets, fonts, favicon
├── src/
│   ├── app/ (or pages/)        # routes: public, portal, embed, candidate, company, admin
│   │   ├── (public)/
│   │   ├── c/[slug]/           # public company portal routes
│   │   ├── embed/c/[slug]/
│   │   ├── candidate/
│   │   ├── company/
│   │   └── admin/
│   ├── components/
│   │   ├── ui/                 # design-system primitives
│   │   ├── jobs/
│   │   ├── applications/
│   │   ├── portal/
│   │   ├── candidate/
│   │   └── admin/
│   ├── layouts/
│   ├── features/               # feature modules (hooks, services, types)
│   ├── lib/
│   │   ├── api/                # API client, endpoints, error mapping
│   │   ├── auth/               # auth context, guards
│   │   ├── i18n/               # config + locales (ar, fr, en)
│   │   └── utils/              # formatters (DZD, dates), validators (phone)
│   ├── styles/                 # global styles, theme tokens
│   └── types/
├── tests/                      # unit, component, e2e
└── package.json
```

---

## 17. Backend Architecture

> `[BACKEND TECHNOLOGY: TO BE DEFINED]`. 🔵 Proposed: Node.js + TypeScript with a layered/modular structure (e.g., NestJS or Express with explicit layering). Concepts apply to any framework (Spring, Laravel, Django, .NET…).

### 17.1 Layers

```text
HTTP Request
  → Middleware (request id, security headers, rate limit, auth, tenant context)
  → Router / Controller   (HTTP concerns only)
  → Validation (DTO / schema)
  → Service               (business logic, transactions, authorization policies)
  → Repository            (data access, tenant scoping)
  → Database / Storage / Queue
```

| Layer | Responsibility | Must not |
|-------|----------------|----------|
| **Controllers** | Parse request, call service, map result to HTTP response. | Contain business rules or SQL. |
| **Validation** | Validate and sanitize input (types, ranges, formats such as Algerian phone). | Trust any client-provided identity/tenant. |
| **Services** | Business rules (verification gate, state machine, duplicate prevention), orchestration, transactions, event emission. | Know about HTTP. |
| **Policies / Authorization** | Role + ownership decisions (`canViewApplication(user, application)`). | Be bypassed by controllers. |
| **Repositories** | Queries/ORM calls; mandatory tenant scoping on tenant tables; no business logic. | Expose unscoped tenant queries. |
| **Middleware** | Cross-cutting concerns. | Hold business logic. |
| **Jobs/Workers** | Async tasks: emails, expiry, cleanup. | Share request-bound state. |
| **Events** | Decouple modules: `ApplicationSubmitted`, `ApplicationStatusChanged`, `JobPublished`. | |

### 17.2 Middleware stack (order matters)

1. Request ID / logging
2. Security headers
3. CORS (allow-list)
4. Body size limits and parsers
5. Rate limiting
6. Authentication (token/session → `req.user`)
7. Tenant context resolution + membership verification (company routes)
8. Authorization (`requirePermission`)
9. Validation
10. Controller
11. Central error handler (last)

### 17.3 Business logic location

Key rules live in **services**, not controllers or the database alone (DB constraints act as a second safety net):

- `JobService.publish()` → checks company verified, required fields, expiry.
- `ApplicationService.apply()` → checks job open, no duplicate, CV ownership, snapshot, emits events inside a transaction.
- `ApplicationService.changeStatus()` → loads application scoped by tenant, validates transition via state machine, writes history, emits event.
- `PortalService.update()` → whitelisted fields, color contrast validation, slug rules.
- `CompanyService.verify()` → admin-only, audit logged.

### 17.4 Error handling

- Domain errors (`NotFoundError`, `ForbiddenError`, `ConflictError`, `ValidationError`, `InvalidTransitionError`) mapped centrally to HTTP responses using the envelope in [Section 15.1](#15-api-architecture).
- Never leak stack traces, SQL errors, or internal paths to clients.
- Unexpected errors logged with request ID; user receives a generic message.
- Transactions rolled back on failure.

### 17.5 Logging and observability (🔵)

- Structured JSON logs with `requestId`, `userId`, `companyId`.
- Never log passwords, tokens, CV contents, or full personal data.
- Health endpoints: `/health/live`, `/health/ready`.
- Metrics and error tracking `[TO BE DEFINED]`.

### 17.6 Suggested folder structure

```text
backend/
├── src/
│   ├── main.ts / app.ts                # bootstrap
│   ├── config/                         # env loading + validation
│   ├── common/
│   │   ├── middleware/                 # auth, tenant, rate-limit, error handler
│   │   ├── errors/                     # domain error classes
│   │   ├── policies/                   # authorization policies/permissions
│   │   ├── validation/                 # shared validators (phone, slug, color)
│   │   └── utils/
│   ├── modules/
│   │   ├── auth/                       # controller, service, dto, tokens
│   │   ├── users/
│   │   ├── companies/                  # profile, members, invitations, verification
│   │   ├── portals/                    # branding, slug, publish, public projection
│   │   ├── jobs/
│   │   ├── candidates/                 # profile, education, experience, skills, resumes
│   │   ├── applications/               # service, state-machine, notes, interviews
│   │   ├── notifications/
│   │   ├── files/                      # upload validation, storage adapter, signed URLs
│   │   ├── reference-data/             # wilayas, categories, skills
│   │   ├── admin/
│   │   ├── analytics/
│   │   └── audit/
│   ├── infrastructure/
│   │   ├── database/                   # connection, migrations, seeds, repositories base
│   │   ├── storage/                    # S3-compatible / local adapters
│   │   ├── queue/                      # job queue + workers
│   │   ├── mail/                       # email provider adapter + templates
│   │   └── cache/
│   └── routes.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
└── package.json
```

---

## 18. Security

> **Honesty note:** This section distinguishes three levels. **Implemented** = exists in code (none are asserted here; the team must update the table). **Planned** = committed scope. **Recommended** = good practice that the team may adopt but has not committed to.

### 18.1 Security controls matrix

| # | Area | Control | Status |
|---|------|---------|--------|
| 1 | Password hashing | Argon2id or bcrypt, salted, adequate cost | 🟡 Planned |
| 2 | Password policy | Minimum length, block very common/breached passwords | 🔵 Recommended |
| 3 | Session/JWT security | Short-lived access token; rotating refresh token in `HttpOnly; Secure; SameSite` cookie; token revocation; no secrets in JWT payload | 🟡 Planned |
| 4 | RBAC | Platform + company roles; permission checks on every protected route | 🟡 Planned |
| 5 | Input validation | Schema validation on all inputs (type, length, format, enum); reject unknown fields | 🟡 Planned |
| 6 | SQL injection | Parameterized queries / ORM only; no string-concatenated SQL | 🟡 Planned |
| 7 | XSS | Output encoding by default in the UI framework; sanitize rich text (allow-list) server-side; no custom CSS/JS from companies; CSP | 🟡 Planned (encoding, sanitization) / 🔵 Recommended (strict CSP) |
| 8 | CSRF | `SameSite` cookies + CSRF token or custom header check for cookie-authenticated state-changing requests; Bearer-token APIs are not CSRF-prone but then token storage must be safe | 🟡 Planned |
| 9 | Rate limiting | Per-IP and per-account limits on login, registration, password reset, apply, uploads; stricter on public endpoints | 🟡 Planned |
| 10 | File upload security | See 18.3 | 🟡 Planned |
| 11 | CV/document validation | Extension + MIME + magic-byte check, size limit, random storage names, optional antivirus scan | 🟡 Planned / 🔵 Recommended (AV scan) |
| 12 | Access control | Deny by default; object-level checks (ownership) on every resource | 🟡 Planned |
| 13 | Tenant isolation | `company_id` scoping, scoped repositories, cross-tenant tests | 🟡 Planned |
| 14 | Row-Level Security | PostgreSQL RLS as defense in depth | 🔵 Recommended |
| 15 | Secure HTTP headers | HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`, `frame-ancestors` (strict except allow-listed embed routes) | 🟡 Planned |
| 16 | HTTPS | TLS everywhere in production; redirect HTTP→HTTPS | 🟡 Planned |
| 17 | CORS | Explicit origin allow-list; no wildcard with credentials | 🟡 Planned |
| 18 | Environment variables | Config via env vars; `.env` never committed; `.env.example` has placeholders only | 🟡 Planned |
| 19 | Secrets management | Secret manager / CI secrets in production; rotation procedure | 🔵 Recommended |
| 20 | Audit logging | Append-only log of sensitive actions with actor, tenant, before/after | 🟡 Planned |
| 21 | Dependency security | Lockfiles, automated vulnerability scanning (e.g., Dependabot/`npm audit`) | 🔵 Recommended |
| 22 | MFA for admins | TOTP-based second factor for platform admins | 🔵 Recommended |
| 23 | Enumeration protection | Generic auth errors; 404 for cross-tenant resources | 🟡 Planned |
| 24 | Backups & recovery | Encrypted automated backups, tested restore | 🔵 Recommended |
| 25 | Personal data protection | Data minimization, retention policy, deletion/export procedures | 🔵 Recommended ⚠️ (Algerian data protection requirements must be verified) |

### 18.2 Security details

**Password hashing.** Passwords are hashed with a slow, salted algorithm. Reset and verification tokens are random, high-entropy, **stored only as hashes**, single-use, and expire quickly.

**JWT/session security.** Keep access tokens short-lived; rotate refresh tokens and detect reuse (revoke the whole token family on reuse); invalidate on password change; use strong signing keys loaded from environment/secret manager; pin the signing algorithm and validate `exp`, `iss`, `aud`.

**RBAC and access control.** *Deny by default.* Every route declares required permission. Object-level authorization is not optional: authentication ≠ authorization.

**Input validation and injection.** Validate on the server regardless of client validation. Use allow-lists for enums (status, role, work mode). Use parameterized queries exclusively. Restrict sort/filter parameters to known columns to avoid injection through dynamic `ORDER BY`.

**XSS.** Job descriptions and company descriptions are user-generated content shown to the public. Store as plain text or restricted Markdown/HTML processed through a **sanitizer with allow-list**; escape on output; avoid `dangerouslySetInnerHTML`-style APIs except on sanitized content. Company branding accepts **tokens, not code**.

**CSRF.** If cookies are used for authentication, apply `SameSite`, CSRF tokens (or double-submit/custom-header) and verify `Origin`/`Referer` on state-changing requests.

**Rate limiting.** Apply limits at reverse proxy and application levels; use stricter limits for authentication, password reset, registration, application submission, and uploads. Use a shared store (cache) for counters.

**Audit logging.** Log: logins (success/failure metadata), verification decisions, job publish/unpublish, member role changes, ownership transfer, portal slug changes, admin actions, CV download by company members (🔵). Logs are append-only and access-restricted.

### 18.3 File upload security (CVs, logos, documents)

| Control | Detail |
|---------|--------|
| Allow-list of types | CVs: PDF and DOCX (`[TO BE DEFINED]`); images: PNG, JPEG, WebP. SVG logos only if sanitized, otherwise rejected. |
| Content verification | Check magic bytes, not just extension or `Content-Type`. |
| Size limits | e.g., CV ≤ 5 MB; images ≤ 2 MB (values to be defined). |
| Storage naming | Random server-generated keys; never use the original filename in the path. |
| Storage location | Outside web root, in private object storage bucket; no directory listing. |
| Access | Short-lived signed URLs after authorization checks; `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff` for downloads. |
| Images | Re-encode/strip metadata (EXIF) server-side. |
| Malware | Optional antivirus scanning (e.g., ClamAV) before marking `clean`. 🔵 |
| Quotas | Limit number/size of files per user and per company. |
| Privacy | CVs contain personal data: restrict access; delete on request and per retention policy. |

### 18.4 Security headers (example target)

```http
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: default-src 'self'; img-src 'self' data: https://<storage-host>; frame-ancestors 'none'
```
Embed routes use `frame-ancestors` with the company's allow-listed origins instead of `'none'`.

---

## 19. Data Flow

### 19.1 User registration (candidate)

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as Frontend
    participant API as API
    participant AUTH as Auth Service
    participant DB as Database
    participant Q as Queue
    participant MAIL as Email Provider

    U->>FE: Submit registration form
    FE->>API: POST /api/auth/register
    API->>API: Validate input and rate limit
    API->>AUTH: register(data)
    AUTH->>DB: Check email uniqueness
    AUTH->>AUTH: Hash password
    AUTH->>DB: Insert user as pending and candidate profile
    AUTH->>DB: Insert email verification token hash
    AUTH->>Q: Enqueue verification email
    AUTH-->>API: User created
    API-->>FE: 201 Created
    Q->>MAIL: Send verification email
    U->>FE: Click verification link
    FE->>API: POST /api/auth/verify-email
    API->>AUTH: verifyEmail(token)
    AUTH->>DB: Mark email verified and user active
    API-->>FE: 200 OK
```

### 19.2 Company creation

```mermaid
sequenceDiagram
    autonumber
    actor O as Company Owner
    participant FE as Frontend
    participant API as API
    participant CS as Company Service
    participant DB as Database
    participant FS as File Storage
    participant NS as Notification Service
    actor PA as Platform Admin

    O->>FE: Fill company registration form
    FE->>API: POST /api/auth/register-company
    API->>CS: registerCompany(data)
    CS->>DB: Begin transaction
    CS->>DB: Insert user, company unverified, owner membership, portal draft with slug
    CS->>DB: Commit
    CS-->>API: Created
    API-->>FE: 201 Created
    O->>FE: Upload verification documents
    FE->>API: POST /api/company/verification-documents
    API->>CS: addDocument(file)
    CS->>FS: Store validated file privately
    CS->>DB: Insert document record and set status pending
    CS->>NS: Emit CompanyVerificationRequested
    NS-->>PA: Notify admin queue
    PA->>API: POST /api/admin/companies/:id/verify
    API->>CS: verify(companyId, adminId)
    CS->>DB: Set verified and write audit log
    CS->>NS: Emit CompanyVerified
    NS-->>O: Notification and email
```

### 19.3 Job creation and publication

```mermaid
flowchart LR
    A["Recruiter submits job form"] --> B["API: authenticate"]
    B --> C["Resolve tenant from membership"]
    C --> D{"Has job:create permission?"}
    D -- "No" --> X["403 Forbidden"]
    D -- "Yes" --> E["Validate and sanitize fields"]
    E --> F["Insert job as draft with company_id from context"]
    F --> G["Recruiter clicks Publish"]
    G --> H{"Company verified and required fields complete?"}
    H -- "No" --> Y["403 or 422 error"]
    H -- "Yes" --> I["Set status published and published_at"]
    I --> J["Write audit log"]
    J --> K["Job visible in marketplace and company portal"]
```

### 19.4 Job application

See the sequence diagram in [Section 13.2](#132-sequence-diagram). Data touched: `applications`, `application_status_history`, `files`/`resumes` (snapshot), `notifications`, `audit_logs`.

### 19.5 Application status update

```mermaid
flowchart TD
    A["PATCH /api/applications/:id/status"] --> B["Authenticate user"]
    B --> C["Resolve company membership"]
    C --> D["Load application WHERE id AND company_id"]
    D --> E{"Found?"}
    E -- "No" --> N["404 Not Found"]
    E -- "Yes" --> F{"Role has application:update_status?"}
    F -- "No" --> G["403 Forbidden"]
    F -- "Yes" --> H{"Transition allowed by state machine?"}
    H -- "No" --> I["409 INVALID_TRANSITION"]
    H -- "Yes" --> J["Begin transaction"]
    J --> K["Update applications.status_id"]
    K --> L["Insert application_status_history"]
    L --> M["Commit and write audit log"]
    M --> O["Emit ApplicationStatusChanged event"]
    O --> P["Create notification for candidate"]
    P --> Q["Queue email if enabled"]
```

### 19.6 Company portal access

```mermaid
sequenceDiagram
    autonumber
    actor V as Visitor
    participant CDN as CDN or Cache
    participant FE as Frontend SSR
    participant API as Public API
    participant DB as Database

    V->>CDN: GET /c/acme-dz
    alt Cached page available
        CDN-->>V: Cached HTML
    else Cache miss
        CDN->>FE: Forward request
        FE->>API: GET /api/public/portals/acme-dz
        API->>DB: Resolve slug to company, check verified and portal published
        API->>DB: Load public branding fields and published jobs
        API-->>FE: Public projection only
        FE->>FE: Render with company theme
        FE-->>CDN: HTML with cache headers
        CDN-->>V: HTML
    end
    V->>FE: Click a job
    FE->>API: GET /api/public/portals/acme-dz/jobs/:jobSlug
    API-->>FE: Public job data
    FE-->>V: Job page with Apply button
```

---
## 20. Algerian Market Localization

> Items marked ⚠️ are **uncertain or legally/administratively sensitive and must be verified** with official sources before being implemented as rules. This README does **not** assert any legal requirement.

### 20.1 Wilayas and geography

| Aspect | Design |
|--------|--------|
| **Wilayas** | Stored in a reference table `wilayas` (`code`, `name_ar`, `name_fr`, `name_en`). Algeria has had **58 wilayas** since the administrative reorganization of 2019 ⚠️ *(verify the official list, numbering, and codes from an official government source before seeding; older datasets list 48)*. |
| **Communes / Daïras** | Optional `communes` table (🔵) if finer location filtering is needed; may be skipped in the first release. |
| **Job location** | Job has a `wilaya_id`; free-text `address_line` optional. Remote/hybrid flagged by `work_mode`. |
| **Search by wilaya** | Wilaya is a first-class filter; the UI also offers "All of Algeria" and "Remote". |
| **Names** | Display names in the active interface language; data loaded in Arabic and French (and English transliteration). |

### 20.2 Algerian phone numbers

| Item | Proposal |
|------|----------|
| Storage format | **E.164**: `+213XXXXXXXXX` (country code `+213`, no leading zero). |
| Input formats accepted | `0550123456`, `+213 550 12 34 56`, `00213550123456` → normalized on input. |
| Mobile pattern | Mobile numbers commonly begin with `05`, `06`, or `07` locally (i.e., `+213 5/6/7 …` internationally), followed by 8 more digits. ⚠️ Verify against current numbering plan. |
| Landline | Local numbers begin with `0` + area code (e.g., `021…` for Algiers). ⚠️ Verify area codes if landline validation is required. Landlines may be accepted with lenient validation. |
| Validation (mobile) | `^(?:\+213\|00213\|0)(5\|6\|7)\d{8}$` (applied before normalization). |
| Display | Local format for Algerian users (`0550 12 34 56`), E.164 for storage and messages. |

> International candidates/companies: phone validation may be relaxed if foreign companies are supported (open question).

### 20.3 Algerian companies

| Aspect | Consideration |
|--------|---------------|
| **Company types** | The company form should allow selecting legal/organization type (e.g., private company, public company, startup, NGO, public institution). ⚠️ The exact legal forms list must be verified (do not invent). |
| **Identifiers** | Algerian businesses are generally associated with identifiers such as commercial register number, tax identification number, and statistical identification number. ⚠️ The **exact names, formats, and which ones the platform may or must request** need verification; the design stores them in a flexible `registration_identifiers` JSON field until confirmed. |
| **Verification** | Manual document review by a platform admin (see [Section 14](#14-company-portal-workflow)). Automatic verification against official registries is 🟣 Future and ⚠️ depends on availability of official APIs. |
| **Company size & sector** | Standardized ranges and sector list (`industries`). |
| **Address** | Wilaya + commune + free-text address line; postal code optional. ⚠️ |

### 20.4 Local job categories

Job categories should reflect the Algerian economy. A starting list (🔵 *to be reviewed with domain knowledge and real postings*):

- Information technology & telecommunications
- Engineering (civil, mechanical, electrical, industrial)
- Oil, gas, energy & mining
- Construction & public works
- Banking, finance & insurance
- Accounting & audit
- Sales, marketing & customer service
- Logistics, transport & supply chain
- Healthcare & pharmaceuticals
- Education & training
- Administration & office support
- Human resources
- Legal
- Agriculture & agri-food
- Manufacturing & industrial production
- Tourism, hospitality & restaurants
- Media, design & creative
- Skilled trades & technicians
- Public sector & NGOs
- Internships & graduate programs

Categories are **data, not code** (managed by admins) with `name_ar/fr/en`.

### 20.5 Languages: Arabic, French, English

| Topic | Design |
|-------|--------|
| **Interface languages** | Arabic (`ar`, **RTL**), French (`fr`), English (`en`). Arabic and French are expected to be the most used; English is included per project requirement. ⚠️ Confirm language priorities with target users. |
| **Default language** | Default platform language `[TO BE DEFINED]` (e.g., French or Arabic); each user can select and persist a preferred language. |
| **Company portal language** | Company chooses default portal language; the portal can offer a language switcher. |
| **Job content language** | Jobs can be authored in one language (`jobs.language`); multilingual job content is 🟣 Future. |
| **Reference data** | Multilingual columns for wilayas, categories, skills, contract types. |
| **UI/UX for RTL** | Mirrored layouts via CSS logical properties; bidirectional text support (Arabic with Latin names/numbers); appropriate Arabic-capable fonts. |
| **Search** | Full-text search must handle Arabic and French (diacritics, normalization of Arabic letter variants). `[TO BE DEFINED: search approach]` |
| **Digits** | Western Arabic digits (0–9) are proposed by default for consistency ⚠️ confirm preference. |
| **Emails/notifications** | Templates per language, chosen by `preferred_language`. |

### 20.6 Currency: DZD

- Salaries stored as **integers in DZD** (no floating point), with `salary_min_dzd` / `salary_max_dzd`.
- Display examples: `120 000 DA`, `120,000 DZD` depending on locale; formatting handled by locale utilities.
- Salary is **optional** and its visibility is controlled per job (`salary_visible`), reflecting the common practice of not always publishing salaries. ⚠️ Local practice should be confirmed.
- Salary period (monthly assumed) should be explicit in the UI. ⚠️ Confirm whether net/gross needs to be specified.

### 20.7 Address structure

```text
Address line (free text)   e.g., "Cité 1000 logements, Bt. 4"
Commune                    optional reference / free text
Wilaya                     reference (required for companies and jobs)
Postal code                optional
Country                    Algeria (default)
```

### 20.8 Local recruitment practices

The following are **assumptions to validate** (e.g., via interviews with HR staff of Algerian SMEs) and not confirmed requirements:

| Assumption | Impact on design |
|------------|------------------|
| Many companies recruit via social media, email, and phone; CVs may arrive as PDF or Word files. | CV upload as PDF/DOCX; simple, low-friction apply flow. |
| Phone contact is important to recruiters. | Phone number is a first-class candidate field (visible to a company only after application). |
| Candidate profile photo is sometimes included in CVs locally. | Photo is optional in profile; avoid making it mandatory (discrimination risk). ⚠️ Evaluate fairness/legal implications. |
| Recruitment may involve written tests and in-person interviews. | Interview model supports on-site mode and location. |
| Internships and graduate programs are significant. | Contract types include internship/apprenticeship; entry-level filter. |
| Mobile data constraints may matter. | Lightweight pages, image optimization. |
| Public employment services and national schemes exist. | ⚠️ Integration/alignment with such services is **not assumed**; to be investigated. |
| Data protection regulation exists in Algeria. | ⚠️ Applicable obligations (consent, retention, declaration) **must be verified**; the design includes data minimization, retention, and deletion as precautionary measures. |

---

## 21. Non-Functional Requirements

> Targets are **🔵 proposed** and should be validated with the team and supervisors.

| Category | Requirement | Target / Approach |
|----------|-------------|-------------------|
| **Performance** | Fast page and API responses | Public pages TTFB < 500 ms (cached); API p95 < 300 ms for common reads; DB indexes; pagination; CDN/caching for public portals. |
| **Scalability** | Handle growth in companies/jobs/applications | Stateless API servers behind a load balancer; DB read replicas if needed; object storage for files; queue for async work. Shared-schema tenancy scales to many small tenants. |
| **Availability** | Platform accessible reliably | Target ≈ 99.5% for the academic project (higher in production); health checks; automatic restarts; backups. |
| **Security** | Protect personal and company data | See [Section 18](#18-security); OWASP Top 10 awareness; tenant isolation tests. |
| **Maintainability** | Easy to evolve | Modular monolith, layered code, linting, formatting, code review, documentation, test coverage targets (e.g., ≥ 70% on services). |
| **Usability** | Easy for non-technical HR users | Simple flows, clear status labels, previews, helpful errors, minimal steps to apply. |
| **Accessibility** | Inclusive UI | WCAG 2.1 AA as a goal: semantic HTML, keyboard navigation, contrast validation (including company colors), alt text. |
| **Responsiveness** | Works on phones, tablets, desktops | Mobile-first design; tested on common viewport sizes. |
| **Localization** | Arabic/French/English | i18n framework, RTL support, locale-aware formatting (DZD, dates). |
| **Reliability** | No data loss, consistent state | Transactions for multi-step operations; idempotent job handlers; retry with backoff for emails; daily backups and tested restores. |
| **Observability** | Diagnose issues | Structured logs, request IDs, health endpoints, error tracking. |
| **Privacy & compliance** | Respect user data | Data minimization, deletion on request, retention policy. ⚠️ Legal obligations to verify. |
| **Portability** | Avoid lock-in | Containerized deployment; S3-compatible storage abstraction; environment-based configuration. |
| **Capacity (assumed)** | Initial sizing | e.g., up to 500 companies, 50 000 candidates, 5 000 active jobs in the first phase. *(assumption; adjust)* |

---

## 22. Technology Stack

> **No technology has been confirmed by the information provided for this README.** The table below proposes a coherent modern stack (🔵 **Proposed**) and lists the placeholders the team should replace once decisions are made. **None of these is claimed as implemented.**

| Layer | Proposed (🔵) | Placeholder to fill | Rationale |
|-------|---------------|---------------------|-----------|
| **Frontend framework** | React with an SSR-capable framework (e.g., Next.js) + TypeScript | `[FRONTEND TECHNOLOGY]` | SSR/ISR for SEO and fast public portals; large ecosystem. |
| **Styling / UI** | Tailwind CSS or CSS Modules + accessible component primitives; CSS variables for portal theming | `[UI LIBRARY]` | Token-based theming; RTL via logical properties. |
| **State / data fetching** | React Query (or SWR) + light global store | `[STATE MANAGEMENT]` | Server-state caching. |
| **i18n** | `next-intl` / `i18next` style library | `[I18N LIBRARY]` | ar/fr/en + RTL. |
| **Backend runtime/framework** | Node.js + TypeScript with NestJS (or Express with explicit layering) | `[BACKEND TECHNOLOGY]` | Modular structure, DI, validation pipes. Alternatives: Laravel, Django, Spring Boot, ASP.NET. |
| **API style** | REST + OpenAPI spec | `[API STYLE]` | Simple, well-understood, documented. |
| **Validation** | Schema validation (e.g., Zod / class-validator) | `[VALIDATION LIBRARY]` | Strict input validation. |
| **Database** | PostgreSQL | `[DATABASE]` | Relational integrity, RLS, JSONB, partial indexes, full-text search. |
| **ORM / migrations** | Prisma, TypeORM, or Drizzle (or SQL migrations) | `[ORM / MIGRATION TOOL]` | Versioned schema. |
| **Cache / queue** | Redis (+ BullMQ-style queue) | `[CACHE / QUEUE]` | Rate limiting, sessions/denylist, async jobs. |
| **Authentication** | Argon2id/bcrypt + JWT access + rotating refresh cookies (or server sessions) | `[AUTH STRATEGY]` | See [Section 12](#12-authentication-and-authorization). |
| **File storage** | S3-compatible object storage (e.g., MinIO locally; cloud/provider in production) | `[STORAGE PROVIDER]` | Private buckets, signed URLs. |
| **Email** | SMTP provider / transactional email service (Mailpit/MailHog in dev) | `[EMAIL PROVIDER]` | Notifications. ⚠️ Deliverability to Algerian email providers should be tested. |
| **Search** | PostgreSQL full-text search initially; dedicated engine later | `[SEARCH ENGINE]` | Keep MVP simple; 🟣 Future: dedicated search. |
| **Testing** | Jest/Vitest, Supertest, Testing Library, Playwright | `[TEST TOOLS]` | See [Section 32](#32-testing-strategy). |
| **Containerization** | Docker + Docker Compose | `[CONTAINER TOOLING]` | Reproducible environments. |
| **CI/CD** | GitHub Actions (or GitLab CI) | `[CI/CD]` | Lint, test, build, deploy. |
| **Deployment** | VPS/cloud with reverse proxy (Nginx/Caddy) or PaaS | `[HOSTING]` | ⚠️ Hosting location and data residency considerations require verification. |
| **Monitoring** | Structured logs + error tracking + uptime checks | `[MONITORING]` | Operations. |
| **API docs** | OpenAPI/Swagger UI | `[API DOCS TOOL]` | Contract and testing. |

---

## 23. Project Structure

> 🔵 **Proposed** structure; adapt to the final stack.

```text
dz-recruit/
├── README.md
├── LICENSE                         # [TO BE DEFINED]
├── CONTRIBUTING.md
├── docker-compose.yml              # PostgreSQL, Redis, MinIO, Mailpit (dev)
├── .gitignore
├── .editorconfig
├── .github/
│   ├── workflows/                  # CI pipelines (lint, test, build)
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── ISSUE_TEMPLATE/
│
├── frontend/                       # Web application (see Section 16)
│   ├── public/
│   ├── src/
│   │   ├── app/                    # routes: public, c/[slug], embed, candidate, company, admin
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── features/
│   │   ├── lib/                    # api client, auth, i18n, utils
│   │   ├── styles/
│   │   └── types/
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── backend/                        # API and business logic (see Section 17)
│   ├── src/
│   │   ├── config/
│   │   ├── common/                 # middleware, errors, policies, validation
│   │   ├── modules/                # auth, companies, portals, jobs, candidates,
│   │   │                           # applications, notifications, files, admin, ...
│   │   └── infrastructure/         # db, storage, queue, mail, cache
│   ├── tests/
│   │   ├── unit/
│   │   ├── integration/
│   │   └── e2e/
│   ├── .env.example
│   └── package.json
│
├── database/
│   ├── migrations/                 # versioned schema changes
│   ├── seeds/
│   │   ├── wilayas.*               # ⚠️ verified official list
│   │   ├── job_categories.*
│   │   ├── skills.*
│   │   ├── contract_types.*
│   │   └── application_statuses.*
│   ├── schema/                     # generated/handwritten schema reference
│   └── scripts/                    # backup/restore, maintenance
│
├── docs/
│   ├── requirements/               # SRS, user stories, use cases
│   ├── architecture/               # diagrams (Mermaid sources), ADRs
│   │   └── adr/                    # Architecture Decision Records
│   ├── database/                   # ERD, data dictionary
│   ├── api/
│   │   └── openapi.yaml            # API contract
│   ├── security/                   # threat model, security checklist
│   ├── testing/                    # test plan, reports
│   ├── ui/                         # wireframes, mockups, design tokens
│   └── reports/                    # university deliverables
│
└── infrastructure/                 # deployment (optional)
    ├── nginx/ or caddy/
    ├── docker/
    └── scripts/
```

### 23.1 Directory responsibilities

| Directory | Responsibility |
|-----------|----------------|
| `frontend/` | All UI: public site, company portals, embed routes, candidate/company/admin dashboards. No business rules beyond UX validation. |
| `backend/` | REST API, authentication, authorization, business logic, data access, workers. Single source of truth for rules. |
| `backend/src/modules/` | One folder per domain module, each containing controller, service, repository, DTOs, tests. |
| `backend/src/common/policies/` | Central authorization rules (who can do what on which resource). |
| `database/migrations/` | Immutable, ordered schema changes. Never edit a migration already merged to `develop`. |
| `database/seeds/` | Reference data (wilayas, categories, statuses) and development sample data. Seeds must not contain real personal data. |
| `docs/` | Documentation deliverables for evaluation and onboarding. |
| `docs/architecture/adr/` | Short records of key technical decisions (e.g., "ADR-001 Shared-schema multi-tenancy"). |
| `docs/api/openapi.yaml` | Machine-readable API contract. |
| `infrastructure/` | Deployment configuration and scripts. |
| `.github/workflows/` | Automated checks on every pull request. |

---

## 24. Installation and Setup

> Commands assume the **proposed stack** (Node.js + PostgreSQL + Redis + S3-compatible storage). Replace with the actual commands once the stack is confirmed. Placeholders are in `[BRACKETS]`.

### 24.1 Prerequisites

| Tool | Version (proposed) |
|------|--------------------|
| Git | ≥ 2.30 |
| Node.js | `[NODE VERSION, e.g. LTS]` |
| Package manager | `[npm / pnpm / yarn]` |
| Docker + Docker Compose | recent stable |
| PostgreSQL | `[VERSION]` (via Docker or local) |

### 24.2 Clone the repository

```bash
git clone [REPOSITORY_URL] dz-recruit
cd dz-recruit
git checkout develop
```

### 24.3 Environment variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Edit the values (see [Section 25](#25-environment-variables)). **Never commit `.env` files.**

Generate strong secrets locally, for example:
```bash
openssl rand -base64 48   # use output for JWT secrets
```

### 24.4 Start infrastructure services

```bash
docker compose up -d      # PostgreSQL, Redis, MinIO (S3-compatible), Mailpit
docker compose ps         # verify services are healthy
```

### 24.5 Install dependencies

```bash
cd backend  && npm install    # [or: pnpm install / yarn]
cd ../frontend && npm install
```

### 24.6 Database setup and migrations

```bash
cd backend
npm run db:create             # [TO BE DEFINED] creates the database if not existing
npm run db:migrate            # [TO BE DEFINED: migration command of chosen tool]
npm run db:seed               # roles, application statuses, wilayas, categories, skills
```
Create the first platform administrator (never via public registration):
```bash
npm run admin:create -- --email admin@example.com   # [TO BE DEFINED] password prompted interactively
```

### 24.7 Create the storage bucket (development)

Create a **private** bucket (e.g., `dz-recruit-dev`) in the MinIO console (`http://localhost:9001`) or via a provided script:
```bash
npm run storage:init          # [TO BE DEFINED]
```

### 24.8 Run in development mode

Terminal 1 — backend:
```bash
cd backend
npm run dev                   # http://localhost:4000 (hot reload)
```
Terminal 2 — frontend:
```bash
cd frontend
npm run dev                   # http://localhost:3000
```
Optional — worker for emails and expiry jobs:
```bash
cd backend
npm run worker:dev            # [TO BE DEFINED]
```

Verify:
- API health: `GET http://localhost:4000/health/live`
- Open `http://localhost:3000`
- Emails sent in dev appear in Mailpit at `http://localhost:8025`

### 24.9 Tests and linting

```bash
cd backend  && npm run lint && npm test
cd frontend && npm run lint && npm test
```

### 24.10 Production build

```bash
# Backend
cd backend
npm ci
npm run build
NODE_ENV=production npm run db:migrate:deploy   # [TO BE DEFINED]
NODE_ENV=production npm run start               # [TO BE DEFINED]

# Frontend
cd frontend
npm ci
npm run build
npm run start                                   # [TO BE DEFINED]
```

Production notes:
- Provide environment variables through the host / secret manager, not files in the repository.
- Run behind a reverse proxy with **HTTPS**.
- Run migrations as a separate, controlled deployment step.
- Run the worker process separately from the API process.
- For subdomain-based portals: configure wildcard DNS (`*.your-domain`) and a wildcard TLS certificate (🔵 Proposed).

### 24.11 Troubleshooting

| Problem | Likely cause / fix |
|---------|--------------------|
| `ECONNREFUSED` to DB | Docker services not running or wrong `DATABASE_URL`. |
| CORS errors in browser | `CORS_ALLOWED_ORIGINS` doesn't include the frontend URL. |
| Cookies not set locally | `COOKIE_SECURE=true` over `http`; set to `false` in dev only. |
| Uploads fail | Bucket missing or storage credentials wrong. |
| Emails not delivered in dev | Check Mailpit and `SMTP_*` variables. |

---

## 25. Environment Variables

> `.env.example` — **placeholders only. Never commit real secrets.** Variable names are 🔵 proposed.

### 25.1 `backend/.env.example`

```dotenv
# ─── Application ───────────────────────────────────────────
NODE_ENV=development
APP_NAME=DZ-Recruit
PORT=4000
API_BASE_URL=http://localhost:4000
FRONTEND_URL=http://localhost:3000
PLATFORM_DOMAIN=localhost:3000            # base domain used for portal URLs
PORTAL_URL_MODE=path                      # path | subdomain  (custom domains: future)
LOG_LEVEL=debug

# ─── Database ──────────────────────────────────────────────
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/dz_recruit
DATABASE_SSL=false
DATABASE_POOL_MAX=10

# ─── Cache / Queue ─────────────────────────────────────────
REDIS_URL=redis://localhost:6379

# ─── Authentication ────────────────────────────────────────
JWT_ACCESS_SECRET=CHANGE_ME_LONG_RANDOM_VALUE
JWT_ACCESS_TTL=15m
REFRESH_TOKEN_TTL=30d
COOKIE_DOMAIN=localhost
COOKIE_SECURE=false                       # MUST be true in production
COOKIE_SAMESITE=lax
PASSWORD_HASH_ALGORITHM=argon2id          # or bcrypt
BCRYPT_COST=12                            # used only if bcrypt
EMAIL_VERIFICATION_TTL=24h
PASSWORD_RESET_TTL=1h

# ─── Security ──────────────────────────────────────────────
CORS_ALLOWED_ORIGINS=http://localhost:3000
RATE_LIMIT_WINDOW_SECONDS=60
RATE_LIMIT_MAX_REQUESTS=100
LOGIN_RATE_LIMIT_MAX=5
TRUST_PROXY=false

# ─── File storage (S3-compatible) ──────────────────────────
STORAGE_DRIVER=s3                         # s3 | local (dev only)
S3_ENDPOINT=http://localhost:9000
S3_REGION=us-east-1
S3_BUCKET=dz-recruit-dev
S3_ACCESS_KEY=CHANGE_ME
S3_SECRET_KEY=CHANGE_ME
S3_FORCE_PATH_STYLE=true
SIGNED_URL_TTL_SECONDS=300
MAX_CV_SIZE_MB=5
MAX_IMAGE_SIZE_MB=2
ALLOWED_CV_MIME_TYPES=application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document

# ─── Email ─────────────────────────────────────────────────
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM="DZ-Recruit <no-reply@example.com>"

# ─── Localization ──────────────────────────────────────────
DEFAULT_LANGUAGE=fr                       # ar | fr | en  [TO BE DEFINED]
SUPPORTED_LANGUAGES=ar,fr,en
DEFAULT_COUNTRY_CALLING_CODE=213

# ─── Business settings ─────────────────────────────────────
JOB_DEFAULT_VALIDITY_DAYS=30
REQUIRE_COMPANY_VERIFICATION_TO_PUBLISH=true
ALLOW_REAPPLY_AFTER_REJECTION=false
MAX_ACTIVE_JOBS_PER_COMPANY=50

# ─── Monitoring (optional) ─────────────────────────────────
ERROR_TRACKING_DSN=
```

### 25.2 `frontend/.env.example`

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api     # [name depends on chosen framework]
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_PLATFORM_DOMAIN=localhost:3000
NEXT_PUBLIC_DEFAULT_LANGUAGE=fr
NEXT_PUBLIC_SUPPORTED_LANGUAGES=ar,fr,en
```
> Variables exposed to the browser (e.g., with a `PUBLIC` prefix) must **never** contain secrets.

---
## 26. User Stories

> Priorities: **M** = Must have · **S** = Should have · **C** = Could have. All stories are 🟡 Planned unless marked 🟣 Future.

### 26.1 Candidate

| ID | Story | Priority |
|----|-------|:--------:|
| US-C01 | As a **candidate**, I want to **register with my email and password**, so that **I can create a profile and apply to jobs**. | M |
| US-C02 | As a **candidate**, I want to **verify my email address**, so that **my account is secure and companies can trust my identity**. | M |
| US-C03 | As a **candidate**, I want to **log in and reset my password if I forget it**, so that **I can regain access to my account**. | M |
| US-C04 | As a **candidate**, I want to **complete my profile (education, experience, skills, wilaya)**, so that **recruiters can evaluate me quickly**. | M |
| US-C05 | As a **candidate**, I want to **upload several CVs and choose a default one**, so that **I can apply with the CV best suited to each job**. | M |
| US-C06 | As a **candidate**, I want to **search jobs by keyword**, so that **I can find relevant opportunities fast**. | M |
| US-C07 | As a **candidate**, I want to **filter jobs by wilaya, category, contract type, and salary**, so that **I only see jobs that match my situation**. | M |
| US-C08 | As a **candidate**, I want to **read a complete job description and see who the company is**, so that **I can decide whether to apply**. | M |
| US-C09 | As a **candidate**, I want to **apply to a job with my CV and an optional cover letter**, so that **the company can consider me**. | M |
| US-C10 | As a **candidate**, I want to **be prevented from accidentally applying twice to the same job**, so that **I don't create duplicate applications**. | M |
| US-C11 | As a **candidate**, I want to **track the status of each application**, so that **I know where I stand without contacting the company**. | M |
| US-C12 | As a **candidate**, I want to **receive a notification when my application status changes**, so that **I can react promptly (e.g., prepare for an interview)**. | M |
| US-C13 | As a **candidate**, I want to **withdraw an application**, so that **I can stop a process I'm no longer interested in**. | S |
| US-C14 | As a **candidate**, I want to **save jobs for later**, so that **I can come back and apply when ready**. | S |
| US-C15 | As a **candidate**, I want to **browse a company's own portal**, so that **I can see all its openings and learn about it**. | M |
| US-C16 | As a **candidate**, I want to **use the platform in Arabic, French, or English**, so that **I can work in the language I'm most comfortable with**. | M |
| US-C17 | As a **candidate**, I want to **respond to an interview invitation**, so that **the company knows whether I can attend**. | S |
| US-C18 | As a **candidate**, I want to **delete my account and data**, so that **I control my personal information**. | S |
| US-C19 | As a **candidate**, I want to **receive job recommendations** 🟣, so that **I discover relevant jobs without searching**. | C |

### 26.2 Company (Owner / Administrator)

| ID | Story | Priority |
|----|-------|:--------:|
| US-E01 | As a **company owner**, I want to **register my company**, so that **I can start recruiting through the platform**. | M |
| US-E02 | As a **company owner**, I want to **submit verification documents**, so that **my company is recognized as legitimate and allowed to publish jobs**. | M |
| US-E03 | As a **company admin**, I want to **edit my company profile**, so that **candidates get accurate information about us**. | M |
| US-E04 | As a **company admin**, I want to **upload my logo and cover image**, so that **my recruitment portal reflects my brand**. | M |
| US-E05 | As a **company admin**, I want to **choose my brand colors and layout**, so that **the portal looks consistent with our identity**. | M |
| US-E06 | As a **company admin**, I want to **preview my portal before publishing**, so that **I avoid showing an unfinished page to candidates**. | S |
| US-E07 | As a **company admin**, I want to **get a unique portal URL**, so that **I can share it publicly**. | M |
| US-E08 | As a **company admin**, I want to **copy an embed snippet or QR code**, so that **I can place the portal on our website or printed material**. | S |
| US-E09 | As a **company admin**, I want to **choose which sections and contact details appear on the portal**, so that **I control what is public**. | S |
| US-E10 | As a **company owner**, I want to **invite colleagues as admins or recruiters**, so that **my HR team can work together**. | M |
| US-E11 | As a **company owner**, I want to **change or remove team members' access**, so that **former employees can no longer see candidate data**. | M |
| US-E12 | As a **company admin**, I want to **see a dashboard of active jobs, applications, and pipeline stages**, so that **I can monitor recruitment progress**. | S |
| US-E13 | As a **company owner**, I want to **be sure other companies can never see my applications or candidates**, so that **my recruitment data remains confidential**. | M |
| US-E14 | As a **company owner**, I want to **transfer ownership to another member**, so that **the account stays manageable if I leave**. | C |
| US-E15 | As a **company admin**, I want to **unpublish my portal temporarily**, so that **I can pause recruitment**. | S |

### 26.3 Recruiter

| ID | Story | Priority |
|----|-------|:--------:|
| US-R01 | As a **recruiter**, I want to **create a job offer as a draft**, so that **I can refine it before publishing**. | M |
| US-R02 | As a **recruiter**, I want to **publish, edit, close, and duplicate job offers**, so that **I can manage openings efficiently**. | M |
| US-R03 | As a **recruiter**, I want to **set an expiry date on a job**, so that **it closes automatically when the deadline passes**. | M |
| US-R04 | As a **recruiter**, I want to **see all applications for a job**, so that **I can screen candidates in one place**. | M |
| US-R05 | As a **recruiter**, I want to **filter and sort applications by status, date, and rating**, so that **I can prioritize**. | S |
| US-R06 | As a **recruiter**, I want to **open a candidate's profile and download their CV**, so that **I can evaluate their qualifications**. | M |
| US-R07 | As a **recruiter**, I want to **move applications through statuses (Under Review, Shortlisted, Interview, Accepted, Rejected)**, so that **the pipeline reflects reality and candidates are informed**. | M |
| US-R08 | As a **recruiter**, I want to **add private internal notes and a rating on an application**, so that **my team can share assessments without the candidate seeing them**. | S |
| US-R09 | As a **recruiter**, I want to **schedule an interview and notify the candidate**, so that **the interview is organized without back-and-forth emails**. | S |
| US-R10 | As a **recruiter**, I want to **receive a notification when a new application arrives**, so that **I can respond quickly**. | S |
| US-R11 | As a **recruiter**, I want to **be blocked from invalid status changes**, so that **the pipeline stays consistent**. | M |
| US-R12 | As a **recruiter**, I want to **bulk-reject or bulk-move applications**, so that **I save time on high-volume jobs**. | C |

### 26.4 Platform Administrator

| ID | Story | Priority |
|----|-------|:--------:|
| US-A01 | As a **platform administrator**, I want to **review submitted company documents and approve or reject companies with a reason**, so that **only legitimate employers publish jobs**. | M |
| US-A02 | As a **platform administrator**, I want to **suspend a company**, so that **its portal and jobs are hidden when it violates the rules**. | M |
| US-A03 | As a **platform administrator**, I want to **search and manage users (suspend/reactivate)**, so that **I can handle abuse and support requests**. | M |
| US-A04 | As a **platform administrator**, I want to **moderate flagged jobs and unpublish them**, so that **fraudulent or inappropriate postings are removed**. | M |
| US-A05 | As a **platform administrator**, I want to **manage wilayas, categories, skills, and contract types**, so that **reference data stays accurate and localized**. | M |
| US-A06 | As a **platform administrator**, I want to **view platform statistics (users, companies, jobs, applications)**, so that **I can monitor adoption and health**. | S |
| US-A07 | As a **platform administrator**, I want to **review audit logs**, so that **I can investigate incidents and ensure accountability**. | S |
| US-A08 | As a **platform administrator**, I want to **configure platform settings and reserved slugs**, so that **I can control platform behavior and prevent impersonating slugs**. | S |
| US-A09 | As a **platform administrator**, I want to **revert a company's branding to defaults**, so that **inappropriate logos or text can be removed quickly**. | S |

---

## 27. Use Case Diagram

Mermaid has no native UML use-case diagram, so a **flowchart** is used: actors on the left, use cases grouped by subsystem.

```mermaid
flowchart LR
    V(["Visitor"])
    C(["Candidate"])
    R(["Recruiter"])
    CA(["Company Admin / Owner"])
    PA(["Platform Admin"])

    subgraph PUB["Public"]
        UC1("Browse and search jobs")
        UC2("View job details")
        UC3("View company portal")
        UC4("Register or log in")
    end

    subgraph CAND["Candidate area"]
        UC5("Manage profile")
        UC6("Manage CVs")
        UC7("Apply to job")
        UC8("Track applications")
        UC9("Withdraw application")
        UC10("Save jobs")
        UC11("View notifications")
        UC12("Respond to interview invitation")
    end

    subgraph COMP["Company area"]
        UC13("Manage company profile")
        UC14("Customize portal branding")
        UC15("Publish portal and share URL")
        UC16("Manage team members")
        UC17("Create and publish jobs")
        UC18("Review applications")
        UC19("Change application status")
        UC20("Add notes and schedule interviews")
        UC21("View company dashboard")
    end

    subgraph ADMIN["Administration"]
        UC22("Verify or reject companies")
        UC23("Manage users")
        UC24("Moderate jobs and portals")
        UC25("Manage reference data")
        UC26("View statistics and audit logs")
        UC27("Configure platform")
    end

    V --> UC1
    V --> UC2
    V --> UC3
    V --> UC4

    C --> UC1
    C --> UC2
    C --> UC3
    C --> UC5
    C --> UC6
    C --> UC7
    C --> UC8
    C --> UC9
    C --> UC10
    C --> UC11
    C --> UC12

    R --> UC17
    R --> UC18
    R --> UC19
    R --> UC20
    R --> UC11

    CA --> UC13
    CA --> UC14
    CA --> UC15
    CA --> UC16
    CA --> UC17
    CA --> UC18
    CA --> UC19
    CA --> UC21

    PA --> UC22
    PA --> UC23
    PA --> UC24
    PA --> UC25
    PA --> UC26
    PA --> UC27

    UC7 -. "requires" .-> UC4
    UC17 -. "requires verified company" .-> UC22
    UC19 -. "triggers" .-> UC11
```

> Note: Company Admin / Owner inherit all Recruiter use cases (not drawn to keep the diagram readable).

---

## 28. Main Business Rules

> **Classification:** 
> **[CONFIRMED]** = stated in the project description provided by the client (Mohammed Mouzaoui, MakeAcademy). 
> **[ASSUMED]** = reasonable assumption by the documentation author; must be validated by the team/supervisor (also listed in [Section 38](#38-assumptions--open-questions)). 
> **[VERIFY]** = depends on Algerian legal/administrative facts that must be verified.

### 28.1 Companies and portals

| ID | Rule | Class |
|----|------|:-----:|
| BR-01 | Only **verified** companies can publish jobs. | [CONFIRMED]* |
| BR-02 | Each company has a **unique slug**, and therefore a unique portal URL. | [CONFIRMED] |
| BR-03 | Slugs are unique platform-wide, case-insensitive, and cannot use reserved words. | [ASSUMED] |
| BR-04 | A company portal is publicly reachable only if the company is `verified` **and** the portal is published. | [ASSUMED] |
| BR-05 | Company portal data exposed publicly includes **only public information** (see [Section 11.7](#117-public-company-portals-and-exposed-data)). | [CONFIRMED] |
| BR-06 | Each company has exactly one owner at any time. | [ASSUMED] |
| BR-07 | Company branding is limited to predefined fields (logo, cover, colors, texts, layout variant); no custom code. | [ASSUMED] |
| BR-08 | Changing a slug keeps the old slug redirecting; old slugs cannot be claimed by others for a grace period. | [ASSUMED] |
| BR-09 | A suspended company's portal and jobs are hidden from the public; existing application data is preserved. | [ASSUMED] |
| BR-10 | The documents and identifiers required for company verification follow Algerian requirements. | [VERIFY] |

\* The need for verification is stated as an example in the project requirements; the exact process is to be defined.

### 28.2 Authorization and tenancy

| ID | Rule | Class |
|----|------|:-----:|
| BR-11 | Only authorized members of a company can manage **that company's** jobs and applications. | [CONFIRMED] |
| BR-12 | **Company A must never access Company B's private data.** | [CONFIRMED] |
| BR-13 | The tenant of an authenticated request is derived server-side from membership, never from client-supplied company IDs. | [ASSUMED] (design rule) |
| BR-14 | Candidates can only view and manage **their own** profile, CVs, saved jobs, and applications. | [CONFIRMED] |
| BR-15 | Recruiters cannot change branding or team membership. | [ASSUMED] |
| BR-16 | Platform admins do not routinely read candidate applications; any such access is audited. | [ASSUMED] |

### 28.3 Jobs

| ID | Rule | Class |
|----|------|:-----:|
| BR-17 | Draft jobs are never publicly visible. | [ASSUMED] |
| BR-18 | A job must have title, description, category, wilaya (or remote flag), contract type, and an expiry date to be published. | [ASSUMED] |
| BR-19 | **Closed or expired jobs cannot receive applications.** | [CONFIRMED] |
| BR-20 | Jobs expire automatically at `expires_at` (status → `expired`) by a scheduled worker. | [ASSUMED] |
| BR-21 | Default and maximum job validity period (e.g., 30 / 90 days) is configurable. | [ASSUMED] |
| BR-22 | Salary values are in DZD; `salary_min ≤ salary_max`. | [ASSUMED] |
| BR-23 | Admin-removed jobs cannot be republished by the company without admin action. | [ASSUMED] |
| BR-24 | Editing a published job is allowed; significant edits after applications exist are recorded (audit). | [ASSUMED] |

### 28.4 Applications

| ID | Rule | Class |
|----|------|:-----:|
| BR-25 | **A candidate cannot apply twice to the same job** (unless explicitly allowed in the future). | [CONFIRMED] |
| BR-26 | Only authenticated **candidates** can apply. | [ASSUMED] |
| BR-27 | The CV used must belong to the applying candidate. | [ASSUMED] |
| BR-28 | An application stores a **snapshot/reference** of the submitted CV, so later changes don't alter what the company received. | [ASSUMED] |
| BR-29 | Application statuses follow the allowed transitions in [Section 29](#29-application-status-lifecycle); every change is recorded with actor and time. | [CONFIRMED/ASSUMED] |
| BR-30 | `Accepted`, `Rejected`, and `Withdrawn` are terminal states. | [ASSUMED] |
| BR-31 | Internal notes and ratings are **never** visible to candidates. | [ASSUMED] |
| BR-32 | Candidate contact details are visible to a company only for candidates who applied to that company's jobs. | [ASSUMED] |
| BR-33 | After rejection, reapplication to the same job is not allowed (configurable). | [ASSUMED] |
| BR-34 | When a job closes/expires, existing applications remain accessible to the company and candidate. | [ASSUMED] |

### 28.5 Data and files

| ID | Rule | Class |
|----|------|:-----:|
| BR-35 | CV files are private and accessible only to the owner and to companies that received an application with that CV. | [ASSUMED] |
| BR-36 | Data retention and deletion periods for candidate data follow applicable law. | [VERIFY] |
| BR-37 | Reference data (wilayas, categories) is managed only by platform admins. | [ASSUMED] |
| BR-38 | Phone numbers are normalized to E.164 (`+213…`) on input. | [ASSUMED] |

---

## 29. Application Status Lifecycle

### 29.1 Statuses

| Code | Label | Meaning | Terminal | Set by |
|------|-------|---------|:--------:|--------|
| `applied` | Applied | Application submitted; awaiting review. | No | System (on submit) |
| `under_review` | Under Review | A recruiter has started evaluating the application. | No | Company member |
| `shortlisted` | Shortlisted | Candidate selected for next stage. | No | Company member |
| `interview` | Interview | Interview proposed/scheduled/in progress. | No | Company member |
| `accepted` | Accepted | Candidate selected / offer extended. | **Yes** | Company member |
| `rejected` | Rejected | Candidate not retained. | **Yes** | Company member |
| `withdrawn` | Withdrawn | Candidate withdrew the application. | **Yes** | Candidate |

> **[ASSUMED]** An explicit `offer` status between `interview` and `accepted` was considered but omitted for simplicity; see [Section 38](#38-assumptions--open-questions).

### 29.2 State diagram

```mermaid
stateDiagram-v2
    [*] --> Applied : Candidate submits application
    Applied --> UnderReview : Recruiter opens and starts review
    Applied --> Rejected : Rejected at first screening
    Applied --> Withdrawn : Candidate withdraws
    UnderReview --> Shortlisted : Profile retained
    UnderReview --> Rejected : Not retained
    UnderReview --> Withdrawn : Candidate withdraws
    Shortlisted --> Interview : Interview scheduled
    Shortlisted --> Rejected : Not retained
    Shortlisted --> Withdrawn : Candidate withdraws
    Interview --> Accepted : Candidate selected
    Interview --> Rejected : Not selected
    Interview --> Withdrawn : Candidate withdraws
    Accepted --> [*]
    Rejected --> [*]
    Withdrawn --> [*]
```

### 29.3 Allowed transitions

| From ↓ / To → | Under Review | Shortlisted | Interview | Accepted | Rejected | Withdrawn |
|---------------|:------------:|:-----------:|:---------:|:--------:|:--------:|:---------:|
| **Applied** | ✔ | ✘ | ✘ | ✘ | ✔ | ✔ (candidate) |
| **Under Review** | — | ✔ | ✘ | ✘ | ✔ | ✔ (candidate) |
| **Shortlisted** | ✘ | — | ✔ | ✘ | ✔ | ✔ (candidate) |
| **Interview** | ✘ | ✘ | — | ✔ | ✔ | ✔ (candidate) |
| **Accepted** | terminal | | | | | |
| **Rejected** | terminal | | | | | |
| **Withdrawn** | terminal | | | | | |

### 29.4 Transition rules

- **Only company members** with `application:update_status` can perform company-side transitions; **only the candidate** can set `withdrawn`.
- Each transition creates an `application_status_history` row (`from`, `to`, `changed_by`, `reason`, timestamp) and an audit log entry.
- Entering `interview` should have an associated `interviews` record (🔵 recommended, not mandatory).
- A **rejection note** is optional; if provided and marked "visible", it is shown to the candidate.
- Skipping stages (e.g., `applied → accepted`) is **not allowed** by default. Whether to allow skip transitions (e.g., direct `applied → shortlisted`) is an open question.
- Reopening a terminal status (e.g., `rejected → under_review`) is **not allowed** by default; if later required, it should be a special, audited action by company admin/owner. **[ASSUMED]**
- The transition table may be implemented in code (state machine) or in the `application_status_transitions` table.

---

## 30. Notifications

### 30.1 Principles

- **Event-driven:** domain services emit events; the notification module subscribes and creates notifications.
- **Asynchronous:** email delivery happens in a worker via a queue with retries; failure never rolls back the business operation.
- **Channels:** in-app (🟡 Planned), email (🔵 Proposed), SMS (🟣 Future).
- **Localized:** templates by user's `preferred_language`; notifications store translation keys and parameters.
- **Preferences:** users can toggle non-critical notification types and channels (🔵).
- **Privacy:** notification content avoids sensitive details in emails (links to platform instead).

### 30.2 Notification catalog

| Event | Recipient | Channel(s) | Content summary | Status |
|-------|-----------|------------|-----------------|:------:|
| Account registered | Candidate/Owner | Email | Verify your email | 🟡 |
| Password reset requested | User | Email | Reset link (short expiry) | 🟡 |
| **Application submitted** | Candidate | In-app, email | Confirmation naming company and job | 🟡 |
| **Application submitted** | Company recruiters/admins | In-app, email (digest optional) | New application for *Job X* | 🟡 |
| **Application status changed** | Candidate | In-app, email | Status updated to *Y* for *Job X at Company* | 🟡 |
| **Candidate shortlisted** | Candidate | In-app, email | You have been shortlisted | 🟡 |
| **Interview scheduled / updated / cancelled** | Candidate | In-app, email | Date, time, mode, location/link | 🟡 |
| Interview response (accepted/declined) | Recruiter | In-app | Candidate response | 🔵 |
| Application withdrawn | Company | In-app | Candidate withdrew | 🔵 |
| Company verification submitted | Platform admins | In-app | New verification request | 🟡 |
| **Company verified / rejected / suspended** | Company owner | In-app, email | Decision and reason | 🟡 |
| Team invitation | Invitee | Email | Invitation link | 🟡 |
| **Job published** | Company creator/admins | In-app | Job is live with link | 🔵 |
| **Job expiring soon** (e.g., 3 days before) | Job creator/admins | In-app, email | Extend or close | 🔵 |
| Job expired / closed | Company | In-app | Job no longer accepting applications | 🔵 |
| Job unpublished by admin | Company | In-app, email | Reason | 🟡 |
| Saved job expiring | Candidate | In-app | Saved job closes soon | 🟣 |
| New matching jobs | Candidate | Email | Recommendations | 🟣 |

### 30.3 Delivery flow

```mermaid
flowchart LR
    E["Domain event emitted"] --> L["Notification listener"]
    L --> P{"User preferences allow?"}
    P -- "No" --> X["Skip channel"]
    P -- "Yes" --> N["Insert in-app notification"]
    P -- "Yes" --> Q["Enqueue email job"]
    Q --> W["Worker renders localized template"]
    W --> M["Send via email provider"]
    M --> OK{"Delivered?"}
    OK -- "Yes" --> S["Mark sent_at"]
    OK -- "No" --> R["Retry with backoff"]
    R --> F["After max retries mark failed_at"]
```

---

## 31. Future Improvements

> 🟣 **All items below are future features and are NOT part of the current scope or implementation.**

| Feature | Description | Notes |
|---------|-------------|-------|
| **AI job recommendations** | Suggest jobs to candidates based on profile, skills, history. | Needs sufficient data; privacy considerations. |
| **CV parsing** | Extract structured data (education, skills, experience) from uploaded CVs to pre-fill profiles. | Arabic/French CV handling is challenging. |
| **CV–job matching / ranking** | Score applications against job requirements to help recruiters prioritize. | Must be transparent and avoid unfair bias; human decision remains final. |
| **AI recruitment assistant** | Help companies draft job descriptions, screening questions, and candidate summaries. | Human review required. |
| **Advanced interview scheduling** | Calendar integration, availability slots, reminders, video links. | Beyond the basic interview record. |
| **Email/SMS notifications (advanced)** | SMS via Algerian telecom/SMS providers; email digests. | ⚠️ Provider availability and regulations to verify. |
| **Custom company domains** | `careers.company.dz` mapped to the portal. | Domain verification + automatic TLS. |
| **Advanced portal themes** | More templates, section builder, multilingual portal content. | Keep security constraints (no arbitrary code). |
| **JavaScript embed widget** | Drop-in job list widget for external sites. | Uses public API + CORS allow-list. |
| **Analytics** | Funnel analytics, time-to-hire, source tracking, portal visit analytics. | |
| **Talent pool & saved searches** | Companies keep promising candidates for future roles; candidates save searches with alerts. | |
| **Messaging** | Secure in-platform chat between recruiters and candidates. | Moderation and abuse handling required. |
| **Mobile application** | Native or cross-platform app for candidates (and recruiters). | |
| **Online assessments** | Quizzes or tests attached to jobs. | |
| **Referral system** | Employee referrals tracked per job. | |
| **Social login** | Login with Google or other providers. | |
| **Public API for ATS integration** | API keys for companies' own tools. | |
| **Reviews / employer profile enrichment** | Culture pages, photos, videos. | Moderation required. |
| **Integration with national employment services** | ⚠️ Feasibility and availability to be investigated; not assumed. | |

---

## 32. Testing Strategy

### 32.1 Test pyramid

| Level | Scope | Tooling (🔵 proposed) | Target |
|-------|-------|-----------------------|--------|
| **Unit** | Pure functions, services with mocked repositories, policies, state machine, validators | Jest/Vitest | ≥ 70–80% coverage on services/policies |
| **Integration** | Services + real database (test container), repositories, migrations | Jest/Vitest + Testcontainers/Docker | All repositories and critical flows |
| **API / contract** | HTTP endpoints, status codes, auth, validation, error envelope | Supertest / Postman-Newman / OpenAPI validators | Every endpoint, success + failure paths |
| **Frontend component** | Components, forms, i18n/RTL rendering | Testing Library | Key components |
| **End-to-end (E2E)** | Full user journeys in a browser | Playwright / Cypress | Critical journeys |
| **Security** | AuthZ, tenant isolation, injection, upload abuse | Custom tests + OWASP ZAP + dependency scanning | Pre-release and CI |
| **Performance** | Load on search and portal pages | k6 / Artillery | Pre-release |
| **Accessibility** | Automated + manual checks | axe, Lighthouse | Key pages |

### 32.2 Unit test examples

| Subject | Example cases |
|---------|---------------|
| **Application state machine** | `applied → under_review` allowed; `applied → accepted` rejected with `INVALID_TRANSITION`; terminal states reject all transitions; only candidate may set `withdrawn`. |
| **Job publish rule** | Publishing fails when company unverified; fails without expiry date; succeeds when valid. |
| **Apply rule** | Rejects closed/expired job; rejects duplicate; rejects CV of another candidate. |
| **Validators** | Algerian phone normalization (`0550123456` → `+213550123456`); invalid numbers rejected; slug rules and reserved words; hex color + contrast check; salary range. |
| **Policies** | Recruiter can't edit portal; admin can't remove owner; sole owner can't demote self. |
| **Password** | Hash ≠ plaintext; verify works; rehash on parameter change. |

### 32.3 Integration test examples

- Company registration creates user + company + owner membership + portal **atomically** (rollback on failure).
- Unique constraint prevents two applications for the same (`job`, `candidate`) even under **concurrent requests**.
- Status change writes history row and updates current status in one transaction.
- Job expiry worker switches overdue jobs to `expired` and doesn't touch others.
- Row-level security (if adopted) blocks cross-tenant reads even for raw queries with the wrong tenant setting.
- Migrations apply cleanly from empty DB and seed reference data.

### 32.4 API test examples

| Scenario | Expected |
|----------|----------|
| `POST /api/auth/login` wrong password | `401` generic error; no user enumeration |
| 6th login attempt in window | `429` |
| `GET /api/applications` without token | `401` |
| Candidate calls `POST /api/jobs` | `403` |
| Recruiter of Company A calls `GET /api/applications/:id` of Company B application | `404` |
| `POST /api/jobs/:id/apply` twice | first `201`, second `409` |
| Apply to expired job | `404`/`409` with explicit code |
| `PATCH /api/applications/:id/status` invalid transition | `409 INVALID_TRANSITION` |
| `GET /api/public/portals/:slug` for unverified company | `404` |
| Public job list never includes drafts or closed jobs | verified |
| Body with extra `companyId` field on job creation | ignored/validated; job created for caller's company |

### 32.5 Frontend test examples

- Job filter form updates query params and results.
- Apply dialog shows company name and chosen CV; disables submit while pending; shows duplicate error.
- Protected route redirects anonymous users to login and returns after login.
- Branding form shows contrast warning for insufficient color contrast; preview updates.
- Arabic locale sets `dir="rtl"`; layout mirrors; numbers/dates formatted correctly.
- Language switcher persists preference.

### 32.6 End-to-end scenarios

1. **Candidate journey:** register → verify email → complete profile → upload CV → search with filters → apply → see status `Applied`.
2. **Company journey:** register company → upload documents → admin approves → customize branding → create and publish job → publish portal → open portal URL as visitor → see branding and job.
3. **Pipeline journey:** candidate applies → recruiter reviews → shortlists → schedules interview → accepts → candidate sees updates and notifications.
4. **Tenant isolation journey:** two companies, two recruiters; each only sees own jobs/applications in UI and API.
5. **Admin journey:** verify/suspend company → portal and jobs disappear from public view.

### 32.7 Security testing

| Area | Tests |
|------|-------|
| **Authorization / IDOR** | Systematically replay each endpoint with another tenant's IDs and another candidate's IDs. Automate in CI as a matrix of (endpoint × role × owner). |
| **Authentication** | Brute-force protection, token expiry, refresh rotation and reuse detection, logout revocation, password reset token single-use. |
| **Injection** | SQL injection payloads in search/filter/sort; NoSQL/ORM operator injection if applicable. |
| **XSS** | Script payloads in job descriptions, company descriptions, candidate names, notes; verify encoding/sanitization. |
| **CSRF** | State-changing requests from foreign origin must fail (if cookie auth). |
| **File upload** | Executable renamed as `.pdf`, polyglot files, oversized files, path traversal filenames, SVG with scripts. |
| **Headers & CORS** | Verify headers; CORS rejects non-allow-listed origins; framing blocked except allowed embed origins. |
| **Rate limiting** | Verify limits on auth, apply, upload endpoints. |
| **Dependency scanning** | Automated in CI. |
| **Manual review** | Threat modeling (STRIDE) of tenant boundary and file access before release. |

### 32.8 CI quality gates (🔵)

On each pull request: lint → type-check → unit tests → integration tests → API tests → build. Merging requires green CI and at least one approving review.

---

## 33. Deployment Architecture

> 🔵 **Proposed.** Concrete hosting `[TO BE DEFINED]`. ⚠️ Hosting location, data residency, and payment/billing constraints should be checked for Algerian context.

### 33.1 Deployment diagram

```mermaid
flowchart TB
    U["Users: candidates, companies, admins, visitors"]
    DNS["DNS with wildcard record for portal subdomains"]
    CDN["CDN and TLS termination"]
    WAF["Reverse proxy / WAF / rate limiting"]

    subgraph APP["Application tier"]
        FE1["Frontend server instance 1"]
        FE2["Frontend server instance 2"]
        API1["API server instance 1"]
        API2["API server instance 2"]
        WK["Background worker"]
    end

    subgraph DATA["Data tier"]
        PG[("PostgreSQL primary")]
        PGR[("PostgreSQL replica - optional")]
        RD[("Redis: cache, rate limit, queue")]
        OBJ[("Private object storage: CVs and documents")]
        PUB[("Public object storage: logos and covers")]
    end

    MAIL["Email provider / notification service"]
    MON["Monitoring, logs, error tracking"]
    BK[("Encrypted backups")]

    U --> DNS
    DNS --> CDN
    CDN --> WAF
    WAF --> FE1
    WAF --> FE2
    WAF --> API1
    WAF --> API2
    FE1 --> API1
    FE2 --> API2
    API1 --> PG
    API2 --> PG
    API1 --> PGR
    API1 --> RD
    API2 --> RD
    API1 --> OBJ
    API1 --> PUB
    RD --> WK
    WK --> PG
    WK --> OBJ
    WK --> MAIL
    PG --> BK
    OBJ --> BK
    API1 --> MON
    API2 --> MON
    WK --> MON
```

### 33.2 Environments

| Environment | Purpose | Notes |
|-------------|---------|-------|
| **Local** | Developer machines | Docker Compose; seeded fake data. |
| **CI** | Automated tests | Ephemeral DB and services. |
| **Staging** | Pre-production validation, demos for evaluation | Mirrors production; anonymized/fake data only. |
| **Production** | Live system | HTTPS only, backups, monitoring. |

### 33.3 Key deployment considerations

- **Stateless services** allow running multiple API/frontend instances behind a load balancer.
- **Public portal caching:** CDN/ISR caches `/c/:slug` pages; cache invalidation on portal/job updates (purge or short TTL).
- **Wildcard DNS and TLS** are required only if subdomain-based portals are used.
- **Migrations** run as a separate deployment step before rolling out new code; backward-compatible migrations (expand/contract) avoid downtime.
- **Worker** runs separately; scheduled tasks (job expiry, notification digests, cleanup) run in the worker.
- **Backups:** automated, encrypted, offsite; periodic restore tests.
- **Secrets:** injected by the platform/secret manager.
- **Zero-downtime deploys:** rolling or blue/green (🔵 for production-grade).
- For the **university demo**, a single VPS or PaaS with Docker Compose is sufficient (🔵).

---
## 34. Git Workflow

> 🔵 **Proposed** (a simplified Git Flow suitable for a student team).

### 34.1 Branches

| Branch | Purpose | Rules |
|--------|---------|-------|
| `main` | Always stable, deployable, tagged releases | Protected; merge only from `develop` (release) or `hotfix/*` via PR; no direct pushes. |
| `develop` | Integration branch for completed features | Protected; merge via PR with passing CI + ≥ 1 review. |
| `feature/<scope>-<short-description>` | One feature or task | Branch from `develop`; delete after merge. Example: `feature/portal-branding-form`. |
| `fix/<scope>-<short-description>` | Non-urgent bug fix | Branch from `develop`. |
| `hotfix/<description>` | Urgent production fix | Branch from `main`; merge into `main` **and** `develop`. |
| `release/<version>` | Release stabilization (optional) | Branch from `develop`; only fixes; merge into `main` and back to `develop`. |
| `docs/<topic>` | Documentation-only changes | |

### 34.2 Workflow

```mermaid
gitGraph
    commit id: "init"
    branch develop
    checkout develop
    commit id: "setup"
    branch feature/auth
    checkout feature/auth
    commit id: "auth-api"
    commit id: "auth-ui"
    checkout develop
    merge feature/auth
    branch feature/jobs
    checkout feature/jobs
    commit id: "jobs-crud"
    checkout develop
    merge feature/jobs
    checkout main
    merge develop tag: "v0.1.0"
```

1. Pick an issue from the board; assign yourself.
2. `git checkout develop && git pull` → `git checkout -b feature/<name>`.
3. Commit small, logical changes frequently.
4. Rebase or merge `develop` regularly to limit conflicts.
5. Push and open a **Pull Request** to `develop` using the PR template.
6. CI runs automatically; fix failures.
7. At least **one teammate reviews**; address comments.
8. **Squash-merge** (or merge commit per team agreement) into `develop`; delete the branch.
9. For a release: PR `develop → main`, tag `vX.Y.Z`.

### 34.3 Commit messages (Conventional Commits)

Format: `<type>(<scope>): <short imperative summary>`

| Type | Use |
|------|-----|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation |
| `style` | Formatting only |
| `refactor` | Code change without behavior change |
| `test` | Adding/updating tests |
| `chore` | Tooling, dependencies, config |
| `perf` | Performance improvement |
| `ci` | CI configuration |

Examples:
```text
feat(applications): enforce allowed status transitions
fix(portal): reject slugs that match reserved words
docs(readme): document multi-tenant isolation layers
test(tenancy): add cross-company access tests for applications
```

### 34.4 Pull request requirements

- Linked issue (`Closes #123`).
- Description: what changed, why, how tested, screenshots for UI changes.
- CI green (lint, tests, build).
- At least one approval; the author does **not** self-approve.
- No secrets, no large unrelated changes.
- Migrations included and reversible where possible.
- Docs/OpenAPI updated if behavior or API changed.

### 34.5 Branch protection (recommended settings)

Require PR reviews, require status checks, disallow force-push on `main`/`develop`, require linear history (optional).

---

## 35. Contribution Guidelines

### 35.1 Getting started as a contributor

1. Read this README, especially [Sections 11](#11-multi-tenant-architecture), [12](#12-authentication-and-authorization), [18](#18-security), and [28](#28-main-business-rules).
2. Set up your environment ([Section 24](#24-installation-and-setup)).
3. Pick or be assigned an issue; discuss the approach if non-trivial.
4. Follow the [Git workflow](#34-git-workflow).

### 35.2 Coding standards

- Follow the configured **linter and formatter** (run before committing; consider pre-commit hooks).
- Use **TypeScript strict mode** or the equivalent in the final stack. 🔵
- Follow the layering rule: controllers → services → repositories. **No business logic in controllers; no SQL outside repositories.**
- Name things in English in code; user-facing strings go through i18n (`ar`, `fr`, `en`) — **no hard-coded UI text**.
- Keep functions small and focused; prefer explicit over clever.
- Comment *why*, not *what*; public functions documented.

### 35.3 Multi-tenancy and security rules (mandatory for all contributors)

1. **Every query on a tenant-owned table must be scoped by `company_id`.** Never fetch a tenant-owned resource by ID alone.
2. **Never trust `companyId` or `userId` from the request body/params for authorization.** Derive from the authenticated context.
3. **Every new endpoint must declare its required role/permission** and have tests for allowed and forbidden cases, including cross-tenant access.
4. **Validate all input**; reject unknown fields.
5. **Public endpoints return explicit public DTOs only.**
6. **Never log secrets, tokens, passwords, or CV contents.**
7. **Never commit secrets** or real personal data. Use `.env.example` and fake seed data.
8. New file upload paths must go through the shared file validation service.
9. Changes touching authentication, authorization, or files require **two reviewers** (🔵).

### 35.4 Testing requirements

- New business logic requires unit tests; new endpoints require API tests; new UI flows require component tests; critical flows require E2E tests.
- Bug fixes include a regression test.
- Do not decrease overall coverage without justification.

### 35.5 Database changes

- Use migrations only; never modify the schema manually.
- Never edit a migration already merged into `develop`; add a new one.
- Update `docs/database/` (ERD, data dictionary) and seeds if needed.
- Consider indexes and tenant scoping for every new table; include `company_id` for tenant-owned data.

### 35.6 Documentation

- Update the README, OpenAPI spec, and ADRs when behavior/architecture changes.
- Record significant decisions as an **ADR** in `docs/architecture/adr/` (context, decision, consequences).

### 35.7 Code review checklist

- [ ] Meets the requirement / user story
- [ ] Layering respected
- [ ] Tenant scoping and authorization present and tested
- [ ] Input validated and output sanitized
- [ ] Errors handled with correct status codes
- [ ] No secrets, no debug leftovers
- [ ] Tests added and passing
- [ ] Translations added for all languages (ar/fr/en)
- [ ] RTL layout checked for new UI
- [ ] Accessibility basics (labels, keyboard, contrast)
- [ ] Docs/OpenAPI updated

### 35.8 Reporting issues

Use the issue templates: **Bug** (steps to reproduce, expected vs actual, environment), **Feature** (user story, acceptance criteria), **Security** (report privately to the team lead, do **not** open public issues for vulnerabilities).

### 35.9 Definition of Done

A task is done when: code merged to `develop`; tests pass in CI; reviewed; documented; no known critical defects; acceptance criteria demonstrated; deployed to staging (when available).

---

## 36. Roadmap

> 🔵 **Proposed roadmap.** Durations are indicative and should be adapted to the module calendar (`[START DATE]` – `[END DATE]`). All phases are 🟡 Planned; the status column must be updated by the team.

| Phase | Name | Main deliverables | Suggested duration | Status |
|:-----:|------|-------------------|:------------------:|:------:|
| **1** | **Requirements** | Stakeholder analysis, functional & non-functional requirements, user stories, use cases, business rules, resolve [open questions](#38-assumptions--open-questions), market research on Algerian recruitment practices | 2 weeks | `[ ]` |
| **2** | **Architecture & Database** | Technology decisions (ADRs), architecture diagrams, ERD, data dictionary, API design (OpenAPI draft), UI wireframes, repository & CI setup | 2 weeks | `[ ]` |
| **3** | **Authentication** | Registration, email verification, login, password reset, token/session handling, RBAC foundation, rate limiting, audit log foundation, i18n skeleton | 2 weeks | `[ ]` |
| **4** | **Company Management** | Company registration, profile, verification workflow (upload + admin review), team members & invitations, tenant context middleware, **tenant isolation tests** | 2–3 weeks | `[ ]` |
| **5** | **Job Management** | Reference data (wilayas, categories, skills), job CRUD, publish/close/expire, public job listing & search/filters, job details | 2–3 weeks | `[ ]` |
| **6** | **Candidate & Applications** | Candidate profile, CV upload & storage, apply flow, application state machine, company pipeline UI, status history, notes, application tracking, saved jobs | 3 weeks | `[ ]` |
| **7** | **Customizable Portals** | Branding (logo, colors, texts, layout), slug management, public portal pages (SSR), preview, publish/unpublish, share link/QR, iframe embed with allow-listed origins | 3 weeks | `[ ]` |
| **8** | **Notifications** | In-app notifications, email templates (ar/fr/en), queue + worker, job expiry scheduler, preferences, interview scheduling basics | 2 weeks | `[ ]` |
| **9** | **Administration, Analytics & Hardening** | Admin dashboard (users, moderation, stats), company dashboard stats, security review, performance tuning, accessibility pass, RTL polish | 2 weeks | `[ ]` |
| **10** | **Testing** | Complete unit/integration/API/E2E suites, security testing, bug fixing, UAT with sample recruiters/candidates | 2 weeks | `[ ]` |
| **11** | **Deployment & Delivery** | Staging & production deployment, monitoring, backups, final documentation, demo data, presentation, final report | 1–2 weeks | `[ ]` |
| **12** | **Post-delivery (🟣 Future)** | Items from [Section 31](#31-future-improvements) | — | — |

> *Adaptation note:* the original 10-phase outline was extended with an **Administration, Analytics & Hardening** phase and split **Testing** from **Deployment**, because administration and security hardening are substantial and should not be left to the last days. Testing, however, must happen **continuously in every phase**, not only in phase 10.

### 36.1 Suggested milestones

| Milestone | Definition |
|-----------|------------|
| **M1 — MVP Core** | Candidate can register, browse jobs, apply; company can register, be verified, publish jobs, and manage applications. |
| **M2 — Portals** | Each verified company has a branded public portal with unique URL and share/embed options. |
| **M3 — Complete** | Notifications, admin tools, security hardening, localization (ar/fr/en), tests passing. |
| **M4 — Release** | Deployed, documented, demonstrated. |

---

## 37. License

> **License: `[TO BE DEFINED]`**

The license has not yet been decided. Until a license is chosen, all rights are reserved by the authors by default. Options to consider with the team and the university's policies:

| Option | Notes |
|--------|-------|
| MIT / Apache-2.0 | Permissive open-source. |
| GPL-3.0 / AGPL-3.0 | Copyleft (AGPL covers network use). |
| Proprietary / "All rights reserved" | Keeps code private. |
| University-specific terms | ⚠️ Check whether the university or module policy claims or restricts intellectual property rights on student projects. |

Once decided, add a `LICENSE` file at the repository root and update this section:

```text
Copyright (c) [YEAR] [TEAM / AUTHORS]
Licensed under the [LICENSE NAME]. See the LICENSE file for details.
```

---

## 38. Assumptions & Open Questions

> Where requirements were ambiguous, this README did **not silently decide**. The items below should be resolved with the supervisor/team **and validated with the client (Mohammed Mouzaoui, MakeAcademy)**, then reflected in the documentation.

### 38.1 Assumptions made in this document

| # | Assumption | Section | Needs confirmation by |
|---|-----------|---------|-----------------------|
| A1 | Tenant = company; shared database and schema with `company_id`. | 11 | Team / supervisor |
| A2 | Portal URL is path-based (`/c/:slug`) in the MVP; subdomains are an optional enhancement; custom domains are future. | 5, 11 | Team |
| A3 | Companies cannot inject custom CSS/JS; branding is limited to tokens and predefined layouts. | 5 | Team |
| A4 | A company must be **verified** by a platform admin before publishing jobs or exposing its portal. | 5, 14, 28 | Supervisor |
| A5 | Candidate accounts are **global** (one account across all company portals). | 5 | Team |
| A6 | Candidates cannot apply twice to the same job; reapplication after rejection is disallowed by default. | 28 | Team |
| A7 | `Accepted`, `Rejected`, `Withdrawn` are terminal; stage skipping is disallowed. | 29 | Team |
| A8 | Apply requires a registered, logged-in candidate with at least one uploaded CV (no anonymous/guest applications). | 13 | Team |
| A9 | CV formats: PDF and DOCX; max sizes as in `.env.example`. | 18, 25 | Team |
| A10 | Interfaces in Arabic (RTL), French, English; default language to be chosen. | 20 | Team |
| A11 | Salaries are optional, stored in DZD per month (period/net-gross to be clarified). | 20 | Team |
| A12 | Platform admins don't routinely read company applications. | 3, 28 | Supervisor |
| A13 | `recruiter_profiles` merged into `company_members`; separate profile table not needed. | 9 | Team |
| A14 | Email is the primary external notification channel; SMS is future. | 30 | Team |
| A15 | Initial capacity assumptions (e.g., hundreds of companies, tens of thousands of candidates). | 21 | Supervisor |
| A16 | Mobile web usage is significant among candidates. | 16, 20 | Validate with data |

### 38.2 Open questions

**Product & scope**

1. Which employer types are in scope: private companies only, or also public institutions, NGOs, recruitment agencies, and foreign companies operating in Algeria?
2. Can a **recruiter publish jobs directly**, or only create drafts that an admin/owner approves? (Per-company policy?)
3. Can one user belong to **multiple companies** in the first release (e.g., an HR consultant)?
4. Should jobs of a company appear in the **central marketplace** by default, or can a company choose **portal-only** (unlisted) mode?
5. Is a separate **`offer`** stage needed between `interview` and `accepted`?
6. Should candidates be allowed to apply **without an account** (guest apply)?
7. Should **company–candidate messaging** be part of the first release, or only status notes and interview invitations?
8. Is **multilingual job content** (same job in Arabic and French) required?
9. Should candidates be able to make their profile **searchable by companies** (talent search), or only visible to companies they apply to?
10. Is a **company directory page** (list of all companies) desired?

**Legal, regulatory, and local context ⚠️**

11. Which **documents and identifiers** can/must the platform request to verify an Algerian company? Is there an official registry or API available?
12. What are the **data protection obligations** (consent, retention periods, declarations, cross-border storage, rights of deletion/access) applicable to candidate data in Algeria?
13. Are there **legal constraints on recruitment advertising** (e.g., mentioning gender/age, use of public employment services, obligations related to national employment agencies) that the platform should enforce or warn about?
14. Are there rules about **hosting data inside Algeria** or on specific providers?
15. Are there constraints about **sending SMS/email** to candidates (providers, consent)?
16. Official **list and codes of wilayas** (58) and whether **communes** are needed.
17. Which **contract types** and **legal terminology** should be offered (confirm local terminology for permanent, fixed-term, internship, apprenticeship, etc.)?

**Technical**

18. Final **technology stack** (all `[TO BE DEFINED]` items in [Section 22](#22-technology-stack)).
19. **JWT vs server-side sessions** ([Section 12.4](#124-sessions-vs-jwt)).
20. Use **PostgreSQL Row-Level Security** or application-level scoping only?
21. Path-based only vs **subdomain-based** portals in the delivered version (requires wildcard DNS/TLS).
22. **Search** implementation for Arabic + French (DB full-text vs dedicated engine).
23. **Malware scanning** of CVs: in scope or not?
24. Hosting and deployment target for the university demo and for a hypothetical production.
25. Default **interface language** and default digits (Western vs Eastern Arabic numerals).

**Process / academic**

26. Required **deliverables** for the Social Engineering module (report, diagrams, demo, presentation) and any mandated notation (UML tools, etc.).
27. Team size, roles, and timeline (to calibrate the [Roadmap](#36-roadmap)).
28. ~~Is there a **client/stakeholder** (e.g., a real company or HR professional) for requirements validation and testing?~~ **Resolved:** Yes — the requirements were provided by **Mohammed Mouzaoui, owner of MakeAcademy (formerly KhadMoney)**, who acts as client / product owner. All `[ASSUMED]` items and open questions above should be validated with him.

---

## 39. Project Status

> The fields below are **placeholders** to be maintained by the team. Nothing is marked as implemented in this README by default.

| Field | Value |
|-------|-------|
| **Project name** | `[PROJECT NAME]` |
| **Current version** | `[e.g., 0.0.0 — documentation only]` |
| **Development stage** | `[Requirements / Design / Development / Testing / Released]` |
| **Last updated** | `[YYYY-MM-DD]` |
| **Repository** | `[REPOSITORY_URL]` |
| **Team** | `[MEMBER NAMES AND ROLES]` |
| **Supervisor** | `[SUPERVISOR NAME]` |
| **Client / Product owner** | Mohammed Mouzaoui — Owner of MakeAcademy (formerly KhadMoney) |
| **Academic year / module** | `[YEAR] — Social Engineering` |

### 39.1 Completed features (✅ Implemented)

`[None listed yet — add features here once implemented and verified]`

- [ ] *(example)* User registration and login

### 39.2 Features in progress

`[To be filled by the team]`

- [ ] *(example)* Company registration and verification workflow

### 39.3 Planned features (🟡 Planned)

Candidate: registration/login, profile & CV management, job search & filters, apply, application tracking, saved jobs, notifications.
Company: registration & verification, profile, branding customization, portal URL, job management, applications pipeline, team management, dashboard.
Admin: company verification, user management, job moderation, reference data, statistics, audit logs, configuration.
Platform: multi-tenant isolation, RBAC, localization (ar/fr/en), file storage, notifications.

### 39.4 Feature tracker (template)

| Module | Feature | Status | Owner | Notes |
|--------|---------|:------:|-------|-------|
| Auth | Candidate registration | 🟡 Planned | `[ ]` | |
| Auth | Login / JWT or session | 🟡 Planned | `[ ]` | |
| Company | Registration + verification | 🟡 Planned | `[ ]` | |
| Portal | Branding customization | 🟡 Planned | `[ ]` | |
| Portal | Public portal page `/c/:slug` | 🟡 Planned | `[ ]` | |
| Portal | Embed (iframe) | 🔵 Proposed | `[ ]` | |
| Jobs | Job CRUD + publish | 🟡 Planned | `[ ]` | |
| Applications | Apply + pipeline | 🟡 Planned | `[ ]` | |
| Notifications | In-app | 🟡 Planned | `[ ]` | |
| Notifications | Email | 🔵 Proposed | `[ ]` | |
| Admin | Verification + moderation | 🟡 Planned | `[ ]` | |
| i18n | ar / fr / en + RTL | 🟡 Planned | `[ ]` | |
| Future | AI recommendations, CV parsing, SMS, custom domains, mobile app | 🟣 Future | — | |

---

<p align="center">
  <sub>DZ-Recruit — Customizable multi-company recruitment platform for Algeria · University project, module "Social Engineering" · Documentation version 0.1.1</sub>
</p>
