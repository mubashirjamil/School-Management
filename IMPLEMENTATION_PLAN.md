# Implementation plan

The requirements describe a commercial product spanning many business domains. Work is divided into reviewable phases; this file records what is actually present.

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Foundation | Monorepo, Vue app shell, Nest API, tenant-aware Prisma identity/subscription schema, local services, setup docs | Implemented; build and code checks pass; database migration awaits Docker/PostgreSQL |
| 2. Identity and tenancy | Registration, approval/trial flow, login, refresh rotation, session revocation, tenant-aware RBAC, audit events | Code and unit checks complete; live database flow awaits migration/runtime |
| 3. Platform administration | Institute lifecycle, plans, subscriptions, usage, support, platform settings | Planned |
| 4. School administration | Branding/settings, users/roles, campuses, academic sessions, classes, sections, subjects | Planned |
| 5. People and academics | Student/guardian/staff records, enrollment/history, timetable and conflict checks | Planned |
| 6. Attendance and learning | Attendance workflows, homework, submissions, class diary, examination/results | Planned |
| 7. Finance and HR | Fees, payments, ledger, expenses, payroll, leave and approvals | Planned |
| 8. Family and communication | Parent/student portals, complaints, notifications, meetings, preferences | Planned |
| 9. Reporting and integrations | Exports, analytics, file storage, device bridge interfaces, operational integrations | Planned |
| 10. Hardening and release | Automated tests, accessibility, load/security checks, backups, deployment and runbooks | Planned |

## Phase 1 acceptance

- [x] Workspace scripts and application configs are present.
- [x] A responsive dashboard shell is navigable.
- [x] API exposes health and Swagger endpoints.
- [x] Prisma schema models tenant-scoped identity and subscription foundations.
- [x] Compose services and environment template are documented.
- [x] Dependencies install and workspace scripts are available.
- [x] Shared/API/web TypeScript checks pass.
- [x] Production build passes.
- [x] Lint passes.
- [x] API health unit test passes.
- [x] Prisma schema validates and client generation succeeds.
- [ ] Database migration and Compose services start (Docker is not installed here).

## Next implementation slice

Phase 2 should add real authentication and institute onboarding, with refresh-token rotation and backend-enforced membership/permissions. Do not expose institute data based solely on a frontend role or tenant selector.

Phase 3 should add Universal Admin institute management and subscription administration screens, plan editing, usage limits, and platform settings. Phase 2 currently supports approval/rejection through protected API routes; it does not yet include a platform administration UI.

## Phase 1 notes

The web dashboard is a navigable product shell; overview figures, activity, and events are illustrative sample values and are labeled accordingly. The module routes explain which work is still planned. The API currently contains only the health route; authentication and business operations are not yet live.


## Phase 2 notes

Registration creates a pending institute by default, an administrator user, a School Admin membership and permission set, and a trial subscription from the selected active plan. The first platform administrator is bootstrapped from environment values during seeding. Login issues short-lived JWT access tokens and an HttpOnly refresh cookie; refresh rotates opaque high-entropy tokens stored as hashes, and detected reuse revokes the token family. Logout revokes one family; logout-all revokes all account sessions. Global guards resolve the user and membership from the database on each protected request, enforce institute status, and check permission grants from persisted roles. Registration, session events, and institute approvals/rejections are audited. The Vue app includes sign-in, school registration, institute selection for multi-school accounts, cookie refresh, and pending-approval feedback.

Phase 2 verification: `npm run build`, `npm run typecheck`, `npm run lint`, `npm run db:validate` (with `DATABASE_URL` set), Prisma client generation, and `npm test` pass (6 suites, 12 tests). The app-module smoke test verifies Nest can resolve controllers and providers without external services. An initial SQL migration was generated from the schema. It has not been applied and auth flows have not been exercised against a live database because Docker's engine is currently inaccessible. Registration logo upload, full platform settings UI, and recovery/email verification remain future work.
