# Mahamma Premium: Project File, Version 1

**Course:** Software Engineering, TD 3 (Agile Methods), assignment A-1
**Client:** Atlas Productivity (Ms. Lina Haddad, Product Director)
**Team:**[Oussama Bouziane]
**Version:** 1 · [10/26/2026]

> Draft status: names, dates and story-point estimates in square brackets or marked "draft" are placeholders for the team to confirm (re-run planning poker, fix the real dates).

## Contents

1. [Vision and Product Goal](#1-vision-and-product-goal)
2. [Scrum Team and rhythm](#2-scrum-team-and-rhythm)
3. [Product Backlog](#3-product-backlog)
4. [Release plan](#4-release-plan)
5. [Sprint 1 plan and Definition of Done](#5-sprint-1-plan-and-definition-of-done)
6. [Top three risks](#6-top-three-risks)
7. [Questions for the client](#7-questions-for-the-client)
8. [Change log](#8-change-log)

---

## 1. Vision and Product Goal

### Product vision

For people who share task lists with family or colleagues, often on weak mobile networks, and who need those lists to be reliable, **Mahamma Premium** is a paid shared to-do service that never loses an edit, even offline, and reminds you at the right time. Unlike today's free app, which sometimes loses or duplicates edits and sends reminders at 3 a.m., it is dependable enough to pay for.

### Product Goal: March release

> Paying subscribers can edit shared lists offline and on several devices without losing changes, receive reminders only outside their quiet hours, and subscribe monthly or yearly by card.

### Why the goal is not "everything in the request"

- Capacity is about **104 points** (8 Sprints × 13), while the full wish list is about **125 points**.
- Some items depend on decisions the client has not made (payment contract, time-zone rule, team roles).
- Smart suggestions and the support tools cannot fit in March.

### Stakeholders invited to the Sprint Reviews

| Stakeholder | Why |
|---|---|
| Ms. Haddad (Product Owner) | Decides priorities and accepts the Increment |
| Mr. Ouali (support lead) | Will use the support tools and handle user complaints |
| 2-3 real users (a family organizer, a small-team lead) | Give feedback on real use |
| Legal adviser (when privacy items are shown) | Checks compliance with law 18-07 and GDPR |

---

## 2. Scrum Team and rhythm

### Roles

| Role | Decision |
|---|---|
| Product Owner | **Ms. Haddad** |
| Scrum Master | [Name] (coaches the team and removes impediments; assigns no tasks) |
| Developers | The six team members; they own the Sprint Backlog |

**Product Owner choice.**
- *Ms. Haddad:* advantage, she decides priorities and has business authority; risk, she also runs marketing, so she may answer slowly. Mitigation: one team member acts as her day-to-day contact.
- *A team member:* advantage, always available; risk, no authority over price and priorities.
- *If the client were available only 2 hours every 2 weeks,* a team-member PO would be the better choice, with the client validating at each Review.

### Rhythm

| Item | Decision |
|---|---|
| Sprint length | 2 weeks (Sunday to Thursday, 10 working days) |
| Sprint Planning | Sunday morning, day 1 |
| Sprint Review | Thursday morning, last day |
| Retrospective | Thursday afternoon, last day |
| Daily Scrum | 15 minutes, same time every working day (e.g. 09:00), Developers only; asynchronous chat when someone has classes |

### Calendar of the first two Sprints (example start, to confirm)

| Sprint | Planning | Review and Retrospective |
|---|---|---|
| Sprint 1 | Sun 8 Nov 2026 | Thu 19 Nov 2026 |
| Sprint 2 | Sun 22 Nov 2026 | Thu 3 Dec 2026 |

---

## 3. Product Backlog

Points are relative estimates of effort, complexity and uncertainty (not hours), relative to the payment item (#9 = 8 points). The order is by value, risk and dependencies.

**Epics:** Sync and offline · Reminders · Payment and subscription · Sharing and teams · Privacy and security · Support tools · Performance · Localization · AI suggestions (later)

| # | Epic | Product Backlog item | Pts | Ready? / question for the client |
|---|---|---|---|---|
| 1 | Sync | **Spike:** compare "last write per field" and a merge algorithm on 100 recorded conflicts | 3 | Ready (timeboxed: 3 days) |
| 2 | Performance | **Spike:** load-test the back end with 800 simultaneous users on a throttled network | 3 | Ready (timeboxed: 3 days) |
| 3 | Sync | **Bug:** a shared list is sometimes duplicated after offline synchronization (300 complaints) | 3 | Ready |
| 4 | Sync | As a user, I want edits to *different fields* of a list merged when I reconnect, so that no change is lost | 4 | Ready |
| 5 | Sync | As a user, I want conflicting edits of the *same field* resolved by a clear rule, so that results are predictable | 4 | Ready after spike #1 |
| 6 | Reminders | As a user, I want no reminder during my quiet hours (default 22:00-07:00, editable), so that I am not woken up | 3 | Ready |
| 7 | Reminders | As a user, I want a reminder before a task's due time, so that I do not forget it | 5 | Ready |
| 8 | Sync | As a user, I want my edits to appear on my other devices immediately, so that we coordinate in real time | 8 | **Not ready:** what does "instant" mean in seconds? |
| 9 | Payment | As a user, I want to pay monthly or yearly by card, so that I get premium features | 8 | **Not ready:** which card provider, when signed? |
| 10 | Payment | As a free user, I want to upgrade and see my plan status, so that I know what I pay for | 5 | Ready after #9 |
| 11 | Payment | As a free user, I want to keep my personal lists and a few shared lists, so that I am not forced to pay | 3 | **Not ready:** what exactly is free vs. premium? |
| 12 | Sharing | As a family organizer, I want to invite relatives to a list by link, so that we coordinate the shopping | 5 | Ready |
| 13 | Privacy | As a user, I want to export all my lists, so that my data stays mine | 3 | Ready |
| 14 | Privacy | As a user, I want to delete my account and data, so that I control my privacy | 5 | **Not ready:** what must be kept or erased (law 18-07, GDPR)? |
| 15 | Reminders | As a traveler, I want quiet hours to follow the right time zone, so that I am not woken abroad | 3 | **Not ready:** which time zone applies when a user travels? |
| 16 | Performance | As a user on weak mobile data, I want my lists to open from a local cache, so that the app stays usable | 5 | Ready |
| 17 | Security | As the company, I want a security and privacy review (access control, personal data), so that we comply with the law | 8 | Ready |
| 18 | Localization | As a user, I want all new screens in Arabic (right-to-left), French and English, so that I use my language | 5 | Ready |
| 19 | Payment | As an Algerian user, I want to pay with CIB or Edahabia, so that I can subscribe locally | 8 | **Not ready:** which local gateway? Nothing signed |
| 20 | Teams | As a team lead, I want to share a list with my whole team, so that everyone sees the work | 8 | **Not ready:** which roles, and who pays? |
| 21 | Teams | As a team admin, I want to remove an employee who left, so that they lose access | 3 | Ready after #20 |
| 22 | Support | As a support agent, I want to see a user's account, so that I can help quickly | 5 | Ready |
| 23 | Support | As a support agent, I want to refund a payment, so that I can solve billing problems | 5 | **Not ready:** depends on the provider (#9) |
| 24 | AI | As a user, I want smart due-date suggestions, so that I plan faster | 13 | **Not ready:** later, out of the March scope |

**Total: 125 points.**

### Why this order (first items)

1. **#1 to #3:** they attack the biggest technical risk (lost and duplicated edits) and fix the most-reported bug. Spikes come early so that later estimates are better.
2. **#4 to #8:** the core promise of the product is reliable sync and correctly timed reminders.
3. **#9 to #11:** payment is needed to earn revenue, and its provider is not signed yet, so it needs lead time.
4. **#12 to #19:** sharing, privacy obligations, performance, language and local payment.
5. **#20 to #24:** teams, support tools and AI come last; they are valuable but not required for a first paid release.

---

## 4. Release plan

**Forecast:** 13 points per Sprint × 8 Sprints = **104 points**.

| Cumulative points up to item | Points |
|---|---|
| #8 | 33 |
| #17 | 78 |
| #19 | 91 |
| #21 | 102 |
| #24 | 125 |

**Expected in March (items #1 to #21, 102 points):** sync fixes and real-time sync, reminders and quiet hours, card and Algerian-card payment, plan status, sharing by link, export and deletion, local cache, security review, localization, team sharing and employee removal.

**Not expected in March (items #22 to #24, 23 points):** support account view, refund tool, smart due-date suggestions. Agents keep using the payment provider's dashboard and the database for now. AI suggestions are explicitly "later" in the client request.

**Caveat:** only 2 points of margin remain, and the team has no velocity yet. The plan is a forecast that is re-checked after each Review.

### If the real velocity is lower

- **At 10 points per Sprint (80 points):** keep items #1 to #17 (78 points: sync, reminders, card payment, export and delete, security review). Postpone localization of new screens, Algerian cards and team features, unless Ms. Haddad reorders them.
- **If the March date moves earlier (about 6 Sprints, 78 points):** the same cut applies.
- In both cases, re-forecast at every Sprint Review and record the decision in the change log.

---

## 5. Sprint 1 plan and Definition of Done

### Sprint 1 Goal

> Edits to different fields of a shared list merge without loss, duplicated lists are fixed, and the team has evidence on the merge strategy and on server capacity.

### Selected items (13 points = forecast)

| # | Item | Pts |
|---|---|---|
| 1 | Spike: merge strategy on 100 conflicts | 3 |
| 2 | Spike: load test with 800 users | 3 |
| 3 | Bug: duplicated shared lists | 3 |
| 4 | Merge of edits to different fields | 4 |
| | **Total** | **13** |

Item #5 (conflicting edits of the same field) stays out of Sprint 1 because it depends on the result of spike #1.

### Definition of Done

An item is Done only if all of the following are true:

1. The code is reviewed and approved by another team member.
2. All automated tests pass and the CI build is green.
3. The acceptance criteria are verified by someone other than the author.
4. The change is merged into the main branch and deployed to the staging environment.
5. No known critical bug remains open for the item.
6. The API contract and the README are updated.
7. **(Mahamma)** Sync features are tested with two devices editing offline at the same time.
8. **(Mahamma)** Personal data is not written to logs (law 18-07 and GDPR).
9. **(Mahamma)** All new user-facing texts exist in Arabic, French and English.

---

## 6. Top three risks

| # | Risk | Likelihood (1-5) | Impact (1-5) | Score | Response |
|---|---|---|---|---|---|
| R1 | The merge algorithm is too complex or unreliable, so edits are still lost | 4 | 4 | 16 | Spike in Sprint 1; fallback to "last write per field"; two-device tests in the DoD |
| R2 | The payment contract or the local gateway is not signed in time | 4 | 4 | 16 | Ask the client in week 1; build behind an interface with a mock provider; order payment early |
| R3 | The March deadline conflicts with Ramadan, and the Product Owner has limited availability | 3 | 4 | 12 | Confirm the exact date; fix a weekly slot with Ms. Haddad; cut scope if the deadline moves |

*Score = likelihood × impact. It ranks risks and is not a probability.*

---

## 7. Questions for the client

Ordered by their impact on the plan:

1. What is the exact launch and campaign date, given that Ramadan 2027 should begin around 8 February (to verify)?
2. Which international card provider and which Algerian payment gateway will be used, and when will the contracts be signed?
3. What does "instant" synchronization mean in seconds, and what does "almost never down" mean (for example 99.9% availability)?
4. Which time zone applies to quiet hours when a user travels?
5. When two people edit the same field offline, may we keep the latest edit, or must both versions be kept?
6. What data must be kept or erased when an account is deleted (including backups) under law 18-07 and GDPR?
7. For team accounts: which roles exist, and who pays (per seat or per team)?
8. What exactly is free and what is premium, and what are the prices?

---

## 8. Change log

Filled in after each Sprint Review.

| Date | What changed | What the team decided | Who decided |
|---|---|---|---|
| | | | |