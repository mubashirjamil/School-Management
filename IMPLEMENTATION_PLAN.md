# Implementation plan

The requirements describe a commercial product spanning many business domains. This file is the **history log** of what has been built and verified. For what to build next, use [PLAN.md](PLAN.md), which splits the remaining work into agent-sized chunks.

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Foundation | Monorepo, Vue app shell, Nest API, tenant-aware Prisma identity/subscription schema, Supabase setup docs | Implemented; build and code checks pass; initial migration applied to development Supabase |
| 2. Identity and tenancy | Registration, approval/trial flow, login, refresh rotation, session revocation, tenant-aware RBAC, audit events | Implemented; login and database connection verified against development Supabase |
| 3. Platform administration | Institute lifecycle, plans, subscriptions, usage, support, platform settings | Institute lifecycle, plan definitions, subscription management, live overview, registration/trial settings, and audit viewer implemented; payment/billing, limits, support, and other settings remain |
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

Continue Phase 3 with subscription changes/history, limit enforcement, payments, platform settings, and support tools. All platform endpoints require backend permission metadata; frontend route checks only control navigation and are not an authorization boundary.

## Phase 1 notes

The school dashboard remains a navigable product shell; overview figures, activity, and events are illustrative sample values and are labeled accordingly. Student, teacher, academic, attendance, finance, and report routes still describe planned work.

## Phase 2 notes

Registration creates a pending institute by default, an administrator user, a School Admin membership and permission set, and a trial subscription from the selected active plan. The first platform administrator is bootstrapped from environment values during seeding. Login issues short-lived JWT access tokens and an HttpOnly refresh cookie; refresh rotates opaque high-entropy tokens stored as hashes, and detected reuse revokes the token family. Logout revokes one family; logout-all revokes all account sessions. Global guards resolve the user and membership from the database on each protected request, enforce institute status, and check permission grants from persisted roles. Registration, session events, and institute approvals/rejections are audited. The Vue app includes sign-in, school registration, institute selection for multi-school accounts, cookie refresh, and pending-approval feedback.

Phase 2 verification: `npm run build`, `npm run typecheck`, `npm run lint`, `npm run db:validate`, Prisma client generation, and `npm test` pass (6 suites, 12 tests). The app-module smoke test verifies Nest can resolve controllers and providers without external services. The migration has been applied to the development Supabase database, the bootstrap administrator login was verified, and the API health route is reachable. Registration logo upload, full platform settings UI, and recovery/email verification remain future work.

## Phase 3 institute directory

Universal Admin can search/filter institutes with pagination and view their administrator, plan, status, and registration date. Pending registrations can be approved or rejected with confirmation. Verification: project typecheck, production build, lint, all 6 API test suites (12 tests), and live endpoint query with an authenticated platform admin passed. Directory is empty until schools register.

## Phase 3 institute and plan administration

Institute detail reads and profile edits are platform operations with audit records; suspending an institute revokes its current refresh sessions. Reactivation is limited to suspended institutes. Plans can be created, edited, and deactivated without breaking existing subscription links. Platform overview, registration/trial settings, a paginated audit viewer, and subscription management now use live database data. Verification: typecheck, production build, and lint pass; 7 API suites/16 tests pass, including status-transition and subscription-filter rules. Admin institute, plan, overview, settings, audit, and subscription list endpoints were exercised against Supabase. Write-action integration coverage and registered-school data remain to do.

## C0.1 academic structure migration (2026-12-22)

- Migration `20261222120000_c0_1_academic_structure` creates `SchoolClass`, `Section` and `Subject`, which were in the schema but missing from the database. It also adds `Section.instituteId` with a composite foreign key to `SchoolClass(id, instituteId)`, `deletedAt` on campuses, sessions, classes, sections and subjects, and switches tenant foreign keys from `ON DELETE CASCADE` to `RESTRICT`.
- The seed now upserts every catalog permission and backfills missing non-platform permissions onto existing School Admin roles.
- School-admin deletes blocked by a foreign key return 409 instead of 500 (unit-tested).
- Verified: migration applied, no schema drift, 25/25 permissions, typecheck, lint and 20 tests pass. Not exercised over HTTP as a school user, because the database has no school yet.
- Found while verifying: the database now in `.env` kept app tables in `public`, which Supabase's `anon` role could read.

## C0.0 database exposure fix (2026-12-22)

- `DATABASE_URL` in `.env` now ends `?schema=school`. Migrations were applied to `school`, and all existing rows were copied with matching counts.
- The old `public` tables and enums were moved, not dropped, to `public_backup_20261222`, with `anon`/`authenticated` access revoked. Drop that schema when it is no longer needed.
- Verified: `anon` and `authenticated` have no USAGE on `school` or on the backup, there is no schema drift, and admin login works.

## Registration timeout fix (2026-12-22)

- `registerInstitute` used to run about 10 sequential statements in an interactive transaction, so it failed against the ap-southeast-2 database once the 5 s limit passed. It now does its read-only lookups in parallel beforehand, generates IDs up front, and writes user, institute (with role, permissions, membership and subscription nested), user-role link and audit entry in one batched transaction.
- `PrismaService` sets interactive transactions to `maxWait` 10 s and `timeout` 15 s as a safety net.
- Verified: unit tests in `auth.register.spec.ts`; 4 live registrations against Supabase returned 201, the new admin could log in, and a duplicate email returned 409. The test data was deleted afterwards. Each registration still takes 7–10 s locally because of the ~300 ms round trip to the database region.

## C0.2 typed academics API (2026-12-22)

- New `modules/academics`: campuses, academic sessions, classes, sections and subjects under `/api/academics`, each with paginated list, create, update and soft delete. `/api/school-admin` now only serves `settings`.
- Request bodies are validated DTOs: unknown fields, blank names, impossible dates, unknown time zones and non-http logo URLs return 400. The Swagger plugin in `nest-cli.json` documents every DTO.
- Session rules: no overlapping dates (both ends inclusive), the first session becomes current, and the current one cannot be deleted while others exist. Campuses, sessions and classes still in use return 409.
- Shared `AuditService`, pagination, validation and request-context helpers; platform administration uses the same audit service. PATCH audit entries now list only the fields that were sent.
- Migrations `c0_2_live_row_uniques` and `c0_2_one_current_session` add partial unique indexes, so a deleted record's code can be reused.
- Root `typecheck`, `test` and `dev:api` build `@school/shared` first, so a fresh pull does not fail on stale shared types.
- Verified: 46 unit tests; 23 live checks against Supabase with two temporary schools (since deleted), including cross-school access and simultaneous saves.

## C0.3 permissions and role templates (2026-12-23)

- 143 school permissions generated from `permissionAreas`; 8 role templates in `role-templates.ts`. Parents and students get separate `portal.*` keys.
- Registration creates all 8 roles and assigns only School Admin. `/api/auth/me` returns `permissions`. Academics and settings routes use one key per action.
- `npm run db:seed` syncs permissions and roles for existing schools and is repeatable. It has been run on the Supabase database.

## Web interface on shadcn-vue (2026-12-23)

- Every page uses shadcn-vue components, a lazy route and its own skeleton. Shared `AppModal`, `ConfirmDialog` and `DeleteDialog` are in `components/app`. What is left of C0.5 is listed in PLAN.md.

## Remaining work checklist

The full product brief is much larger than the current foundation. Items below are not implemented unless marked complete above.

### Phase 2 — identity and tenancy follow-up

- [ ] Email verification and password reset/recovery flows.
- [ ] Registration logo/file upload with validation and private storage.
- [ ] PostgreSQL row-level security policies or another database-enforced tenant boundary; current protection is in the API guards and Prisma query layer.
- [x] Expand and verify default roles/permissions (C0.3).
- [ ] Implement role and user management in Phase 4.
- [ ] Security tests for cross-tenant access, token expiry/reuse, and account lifecycle.

### Phase 3 — finish platform administration

- [x] Institute details and editable profile, suspend/reactivate controls, and institute-change audit records.
- [x] Basic plan create/edit/activate/deactivate with prices, trials, capacity limits, and feature flags.
- [x] Live institute/subscription-count overview, platform registration/trial settings, and paginated audit log viewer.
- [x] View/filter subscriptions and change the linked plan, status, trial end, and subscription end dates; actions are audited.
- [ ] Institute limit editing/enforcement, subscription history UI, discounts/coupons, payment history, invoices, and payment-provider integration.
- [ ] Usage metrics and limit enforcement for students, teachers, campuses, and storage.
- [ ] Platform users, announcements, support tickets, payment settings, and operational health dashboard.
- [ ] Student/teacher totals, revenue metrics, and subscription-expiration indicators; current platform overview shows the data represented in the existing database only.
- [ ] Public marketing site pages: home, features, modules, pricing, about, contact, FAQs, and testimonials.

### Phase 4 — school administration

- [ ] Institute branding/settings: logo, contact details, registration number, currency, timezone, language, theme, and document templates.
- [ ] Campuses and academic sessions, including current-session rules and history.
- [ ] Classes, sections, subjects, class capacity, and teacher assignments.
- [ ] Dynamic role/permission editor, school user invitations, assignments, and access revocation.
- [ ] Tenant-scoped list/search/filter/pagination patterns and audit coverage for every admin operation.

### Phase 5 — people and academics

- [ ] Student admission/profile lifecycle, guardians, emergency and medical data access controls, documents, enrollment, promotion, transfer, withdrawal, and history.
- [ ] CSV/Excel student import with validation and error reporting.
- [ ] Teacher/employee records, qualifications, subjects/classes, documents, salary structure, and employee attendance/leave records.
- [ ] Weekly timetable, teacher/classroom availability, conflict detection, and substitute/duty roster.

### Phase 6 — attendance and learning

- [ ] Student and staff attendance entry, correction approvals, summaries, late/leave statuses, and reports.
- [ ] Homework/materials, student submissions, teacher review and feedback, and parent visibility.
- [ ] Daily class diary and published parent view.
- [ ] Exams, schedules, marks entry/approval, grade calculation, results publishing, merit lists, and report cards.
- [ ] Parent absence notifications; device attendance integrations need a backend bridge and must not be represented as browser-only biometric support.

### Phase 7 — finance and HR

- [ ] Fee structures, student balances, discounts/scholarships/fines, vouchers, receipts, collections, and payment history.
- [ ] Chart of accounts, income/expenses, cashbook, bank accounts, ledger, receivables/payables, and financial statements.
- [ ] Transaction approval and audit history.
- [ ] Salary structures, payroll approvals, advances/loans, payslips, and payment history.
- [ ] Leave types, applications, approvals, and balances.

### Phase 8 — family and communication

- [ ] Parent/student portals and parent-to-child account links with strict access boundaries.
- [ ] Attendance, homework, results, fees, diary, and announcements views for linked children.
- [ ] Complaints/suggestions with assignment, status history, and resolution workflow.
- [ ] Parent-teacher meetings and communication history.
- [ ] In-app notification center and preferences; email, SMS, and push provider integrations.

### Phase 9 — reporting and integrations

- [ ] Exportable student, staff, attendance, finance, admissions, and examination reports (CSV, spreadsheet, PDF, print).
- [ ] Real analytics and dashboard aggregation queries.
- [ ] S3-compatible private file storage, upload validation, authorization, and document branding.
- [ ] Queue workers, scheduled jobs, and real-time events for notifications and background tasks.
- [ ] Device bridge interfaces for QR/RFID/biometric systems and operational integration documentation.

### Phase 10 — hardening and release

- [ ] Complete automated API and UI coverage, including tenant isolation and authorization regressions.
- [ ] Accessibility review, responsive testing across mobile/tablet/desktop, and consistent loading/error/empty states.
- [ ] Rate, load, security, dependency, and data-retention reviews.
- [ ] Production secrets, TLS, backups/restore drills, migrations, monitoring, alerts, and deployment runbooks.
- [ ] Replace development defaults, document recovery/support procedures, and verify production readiness.

## Technology-stack gaps

- [x] Vue Query dependency is present; adoption in live data screens remains to do.
- [ ] Add/use shadcn-vue, TanStack Table, VeeValidate, ECharts, and FullCalendar where the corresponding workflows are implemented.
- [x] BullMQ/Redis and Socket.IO packages are present; queue, Redis connection, and real-time gateway behavior remain unimplemented.
- [ ] Add end-to-end browser tests and API tests for the newly added institute list/filter/actions.
