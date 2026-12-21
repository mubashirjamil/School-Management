# Implementation plan

The requirements describe a commercial product spanning many business domains. Work is divided into reviewable phases; this file records what is actually present.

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

## Remaining work checklist

The full product brief is much larger than the current foundation. Items below are not implemented unless marked complete above.

### Phase 2 — identity and tenancy follow-up

- [ ] Email verification and password reset/recovery flows.
- [ ] Registration logo/file upload with validation and private storage.
- [ ] PostgreSQL row-level security policies or another database-enforced tenant boundary; current protection is in the API guards and Prisma query layer.
- [ ] Expand and verify default roles/permissions; implement role and user management in Phase 4.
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
