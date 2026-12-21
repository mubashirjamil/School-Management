# Implementation plan

The requirements describe a commercial product spanning many business domains. Work is divided into reviewable phases; this file records what is actually present.

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Foundation | Monorepo, Vue app shell, Nest API, tenant-aware Prisma identity/subscription schema, Supabase setup docs | Implemented; build and code checks pass; initial migration applied to development Supabase |
| 2. Identity and tenancy | Registration, approval/trial flow, login, refresh rotation, session revocation, tenant-aware RBAC, audit events | Implemented; login and database connection verified against development Supabase |
| 3. Platform administration | Institute lifecycle, plans, subscriptions, usage, support, platform settings | Initial institute directory, search/status filters, and approval/rejection actions implemented; remaining platform tools planned |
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
- [x] Environment template documents a Supabase connection.
- [x] Dependencies install and workspace scripts are available.
- [x] Shared/API/web TypeScript checks pass.
- [x] Production build passes.
- [x] Lint passes.
- [x] API health unit test passes.
- [x] Prisma schema validates and client generation succeeds.
- [x] Database migration applied to Supabase; admin login verified against it.

## Next implementation slice

Continue Phase 3 with institute detail/lifecycle controls, subscription and plan management, usage limits, and platform settings. All platform institute endpoints require backend permission metadata; frontend route checks only control navigation and are not an authorization boundary.

## Phase 1 notes

The school dashboard remains a navigable product shell; overview figures, activity, and events are illustrative sample values and are labeled accordingly. Student, teacher, academic, attendance, finance, and report routes still describe planned work.

## Phase 2 notes

Registration creates a pending institute by default, an administrator user, a School Admin membership and permission set, and a trial subscription from the selected active plan. The first platform administrator is bootstrapped from environment values during seeding. Login issues short-lived JWT access tokens and an HttpOnly refresh cookie; refresh rotates opaque high-entropy tokens stored as hashes, and detected reuse revokes the token family. Logout revokes one family; logout-all revokes all account sessions. Global guards resolve the user and membership from the database on each protected request, enforce institute status, and check permission grants from persisted roles. Registration, session events, and institute approvals/rejections are audited. The Vue app includes sign-in, school registration, institute selection for multi-school accounts, cookie refresh, and pending-approval feedback.

Phase 2 verification: `npm run build`, `npm run typecheck`, `npm run lint`, `npm run db:validate`, Prisma client generation, and `npm test` pass (6 suites, 12 tests). The app-module smoke test verifies Nest can resolve controllers and providers without external services. The migration has been applied to the development Supabase database, the bootstrap administrator login was verified, and the API health route is reachable. Registration logo upload, full platform settings UI, and recovery/email verification remain future work.

## Phase 3 institute directory

Universal Admin can search/filter institutes with pagination and view their administrator, plan, status, and registration date. Pending registrations can be approved or rejected with confirmation. Verification: project typecheck, production build, lint, all 6 API test suites (12 tests), and live endpoint query with an authenticated platform admin passed. Directory is empty until schools register.
