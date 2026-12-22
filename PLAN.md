# PLAN.md — build plan for the Universal School Management SaaS

This is the working plan for every agent and developer on this repository. It turns the product brief in [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) into **small, ordered chunks**. Each chunk is sized to be done, tested and committed in one focused session.

- **What to build:** [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) (cited as "Spec §N").
- **What to build next, and how:** this file.
- **History of what was already built:** [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) (phase log; keep appending to it).

Last full audit of the codebase: **2026-12-22** (commit `a8d568e`).

---

## Contents

1. [How to work with this plan](#1-how-to-work-with-this-plan)
2. [Current state (audited)](#2-current-state-audited)
3. [Decisions that differ from the spec](#3-decisions-that-differ-from-the-spec)
4. [Engineering conventions (read before coding)](#4-engineering-conventions-read-before-coding)
5. [Chunk map and dependency order](#5-chunk-map-and-dependency-order)
6. [The chunks](#6-the-chunks)
7. [Spec traceability (nothing silently skipped)](#7-spec-traceability-nothing-silently-skipped)
8. [Entity map (Spec §23)](#8-entity-map-spec-23)
9. [Open questions for the product owner](#9-open-questions-for-the-product-owner)

---

## 1. How to work with this plan

### 1.1 Picking a chunk

1. Find the **first chunk whose status is `[ ] todo` and whose "Depends on" chunks are all `[x] done`**. Chunks in the same phase without a dependency between them can run in parallel, as long as they don't touch the same files (see "Touches" in each chunk).
2. Mark it `[~] in progress (your name/branch, date)` in this file in your first commit, so nobody else picks it.
3. Read the chunk's **Spec** sections in `docs/PRODUCT_SPEC.md` before writing code. The chunk lists *what* to build; the spec is the authority on *what the feature must do*.
4. Read [section 4](#4-engineering-conventions-read-before-coding). Every chunk assumes those conventions.

### 1.2 Definition of done (applies to every chunk)

A chunk is `[x] done` only when **all** of these are true. Do not mark it done otherwise (Spec §25 rule 20).

- [ ] Everything under the chunk's **Done when** list works against the real dev database (Supabase), not only in unit tests.
- [ ] New/changed Prisma models have a **migration file committed** (`npm run db:migrate -- --name <chunk-id>-<slug>`), and it has been applied with `npm run db:deploy`.
- [ ] Every new institute-owned table has `instituteId` + index (see 4.2).
- [ ] Every new endpoint has a DTO with `class-validator` rules, `@RequirePermissions(...)`, Swagger decorators, and writes an `AuditLog` row for create/update/delete/approve actions.
- [ ] Every new permission key is in `apps/api/src/modules/auth/permission-catalog.ts` **and** granted to the right default roles (see C0.3), and `npm run db:seed` re-run.
- [ ] Tests: unit tests for service rules, plus at least one **cross-tenant test** proving school A cannot read/change school B's data for each new resource (template in C0.4).
- [ ] Frontend screens have loading, error and empty states; every form validates (VeeValidate + Zod); every list paginates/filters on the server; every action shows a toast.
- [ ] No navigation link, button or menu item points at something unbuilt. Hide it until its chunk lands.
- [ ] `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` all pass.
- [ ] [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) gets a short entry (what was built, how it was verified, what is left). README updated if setup or routes changed.
- [ ] This file: chunk status set to `[x] done (commit <sha>)`, and any follow-up work discovered is added as a new chunk, never silently dropped.

### 1.3 Commands

Run from the repository root (`D:\School-Management`).

| Purpose | Command |
| --- | --- |
| Install | `npm install` |
| Start API + web | `npm run dev` (API :3000, web :5173) |
| Generate Prisma client after any schema change | `npm run db:generate` |
| Create a migration from schema changes | `npm run db:migrate -- --name <name>` |
| Apply committed migrations (Supabase) | `npm run db:deploy` |
| Seed permissions, plan, settings, bootstrap admin, demo data | `npm run db:seed` |
| Type checks (shared, api, web) | `npm run typecheck` |
| Lint | `npm run lint` |
| API tests (Jest) | `npm test` |
| Production build | `npm run build` |
| API docs (when API is running) | http://localhost:3000/api/docs |

Environment: copy `.env.example` → `.env`. `DATABASE_URL` points at the Supabase **session pooler** with `?schema=school`. Never commit `.env`.

> If `npm run typecheck` reports "Property 'xyz' does not exist on type 'PrismaService'", the Prisma client is stale: run `npm run db:generate`.

### 1.4 Status legend

`[ ] todo` · `[~] in progress (who, date)` · `[x] done (commit)` · `[!] blocked (reason)`

---

## 2. Current state (audited)

### 2.1 Health of the codebase (2026-12-22)

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passes (run `npm run db:generate` first after pulling schema changes) |
| `npm run lint` | Passes |
| `npm test` | 12 suites / 46 tests pass |
| Database vs schema | No drift since C0.1 (`prisma migrate diff --exit-code` returns 0; 2 migrations applied) |
| Permissions in DB vs catalog | 25 / 25 since C0.1 (seed upserts the catalog) |
| Database exposure | Fixed by C0.0: app tables are in schema `school`; `anon`/`authenticated` have no USAGE on it (verified). |
| Registration | Fixed 2026-12-22: it used to fail with "Transaction already closed … timeout 5000 ms". Now one batched transaction with pre-generated IDs, and `PrismaService` allows interactive transactions 15 s. Still takes ~7–10 s locally because every statement crosses ~300 ms to the ap-southeast-2 database; deploy the API in the database's region (see §9 Q1). |

### 2.2 What exists

**Backend** (`apps/api/src`)

| Area | Files | Notes |
| --- | --- | --- |
| Bootstrap | `main.ts`, `app.module.ts` | Global prefix `/api`, `ValidationPipe` (whitelist + forbidNonWhitelisted), Swagger at `/api/docs`, CORS from `WEB_ORIGIN` |
| Auth | `modules/auth/*` | Register institute, login, refresh rotation (hashed opaque tokens, reuse detection), logout, logout-all, `/auth/me`, `/auth/plans`. Global guards: Throttler → `JwtAuthGuard` → `TenantMembershipGuard` → `PermissionsGuard`. `@Public()`, `@RequirePermissions()`, `@AllowPendingInstitute()` in `common/auth-metadata.ts` |
| Tenant context | `common/tenant-context*.ts` | `AsyncLocalStorage` holds `{instituteId, userId}`; **not yet used** to auto-scope Prisma queries |
| Platform admin | `modules/institutes/platform-*.ts`, `platform-admin.service.ts` | Institutes list/detail/edit/approve/reject/suspend/activate; plans CRUD; subscriptions list/edit; overview metrics; platform settings; audit log viewer |
| School settings | `modules/institutes/school-admin.*` | `GET/PATCH /api/school-admin/settings` |
| Academics | `modules/academics/*` | Campuses, sessions, classes, sections, subjects: paginated list, get, create, update, soft delete, set current session. **Use this module as the template for new school-scoped modules** |
| Shared API building blocks | `common/audit`, `common/pagination`, `common/validation/fields.ts`, `common/request-context.ts`, `database/institute-transaction.ts` | See 4.2, 4.4 and 4.5 |
| Health | `modules/health/*` | `GET /api/health` (public) |

**Database** (`apps/api/prisma/schema.prisma`, Postgres on Supabase, schema `school`)

Models: `Institute`, `User`, `Campus`, `Membership`, `Role`, `Permission`, `RolePermission`, `UserRole`, `Plan`, `Subscription`, `AcademicSession`, `SchoolClass`, `Section`, `Subject`, `RefreshToken`, `AuditLog`, `PlatformSettings`.
Since C0.1: `Section` carries `instituteId` with a composite foreign key `(classId, instituteId)` → `SchoolClass(id, instituteId)`, so a section can never point at another school's class; `Campus`, `AcademicSession`, `SchoolClass`, `Section`, `Subject` have `deletedAt`; tenant tables use `ON DELETE RESTRICT` from `Institute` (and session → class, class → section), so deleting a record still in use fails instead of cascading. Queries filter `deletedAt: null` explicitly until C1.1. Uniqueness on soft-deletable tables uses **partial unique indexes** (`WHERE "deletedAt" IS NULL`) written by hand in migrations and noted as comments in `schema.prisma`; Prisma ignores them, so never add a matching `@@unique`.

**Frontend** (`apps/web/src`)

- Vue 3 + Vite + TypeScript + Pinia + Vue Router + Tailwind 3 + Axios + Zod + Lucide + `@tanstack/vue-query` (installed, used in a few views).
- Views: `LoginView`, `RegisterView`, `DashboardView` (app shell, sidebar), `DashboardHomeView`/`PlatformDashboardView`, `PlatformInstitutesView`, `PlatformInstituteDetailView`, `PlatformPlansView`, `PlatformSubscriptionsView`, `PlatformSettingsView`, `PlatformAuditView`.
- `ModulePage.vue` is a **placeholder** for `/students`, `/teachers`, `/academics`, `/attendance`, `/finance`, `/reports`, `/settings` ("scheduled for a later phase"). This breaks Spec §25 rules 2–3; fixed by C0.6.
- Not present yet: TanStack Table, VeeValidate, ECharts, FullCalendar, dark mode, public marketing site, any school-admin screens.

**Shared** (`packages/shared/src/index.ts`): `platformRoles` list and `ApiHealth` type only.

**Infrastructure**: Supabase Postgres. As of 2026-12-22 `.env` points at project `wgubzsauxlvmesjbyxoc` (ap-southeast-2), schema `school`. Its old `public` copies of the app tables were moved to the locked schema `public_backup_20261222` (no `anon`/`authenticated` access); drop it once nobody needs it (`drop schema public_backup_20261222 cascade;`). The earlier project "School Management" (`pgawmpdtibelosquhvrm`) is no longer used by `.env`. Redis/BullMQ and Socket.IO packages are installed but **unused**. No file storage, email, SMS or PDF service yet.

---

## 3. Decisions that differ from the spec

The spec asks us not to replace technologies "without a strong technical reason". These are the recorded reasons. Do not reverse them without the product owner.

| Spec item | Decision | Reason / date |
| --- | --- | --- |
| Docker (§2, §26) | **No Docker.** Do not add Dockerfiles or compose files. | Product owner asked to remove Docker on 2026-12-19. Dev database is hosted Supabase. If a production container image is wanted later, it becomes a new chunk only on the owner's request (see §9 Q1). |
| PostgreSQL (§2, §23) | **Supabase-hosted Postgres**, app tables in schema `school` (never `public`) | Supabase exposes `public` through its Data API; keeping app tables in `school` means the anon/authenticated roles cannot reach them. Verified on both projects used so far: `anon` and `authenticated` have no USAGE on `school`. A `DATABASE_URL` without `?schema=school` silently puts tables in `public` and exposes them (happened once, fixed in C0.0). |
| S3-compatible storage (§2) | **Supabase Storage** via its S3-compatible endpoint, behind a `StorageService` interface | Same provider as the DB; S3 API keeps us portable. Private buckets + signed URLs only. |
| Redis + BullMQ (§2) | **Hosted Redis** (e.g. Upstash, TLS URL in `REDIS_URL`) | No Docker for a local Redis. BullMQ is kept as specified. |
| Database-level tenant isolation (§3) | API-level scoping (guards + Prisma extension, C1.1) **plus** Postgres RLS on tenant tables using a session variable (C1.2) | Prisma connects as a privileged role, so RLS must be driven by `set_config('app.institute_id', …)` per transaction. |

---

## 4. Engineering conventions (read before coding)

### 4.1 Backend module layout

One NestJS module per business area under `apps/api/src/modules/<area>/`:

```
modules/students/
  students.module.ts
  students.controller.ts        # thin: routing, decorators, DTOs
  students.service.ts           # business rules, Prisma queries
  students.service.spec.ts      # unit tests for rules
  students.tenant.spec.ts       # cross-tenant isolation tests (C0.4 template)
  dto/create-student.dto.ts     # class-validator + @ApiProperty
  dto/list-students.dto.ts      # extends PaginationQueryDto (C0.2)
```

- Register the module in `app.module.ts`.
- Controllers never touch Prisma directly.
- **Never** accept `Record<string, unknown>` bodies. Always a DTO class.
- Route prefix: school-scoped resources under `/api/<area>` (tenant comes from the token, **never** from the URL or body). Platform resources under `/api/platform/<area>`.

### 4.2 Multi-tenancy rules (Spec §3, §23)

- Every institute-owned table has `instituteId String @db.Uuid`, a relation to `Institute`, and `@@index([instituteId, ...])`. This includes child tables like `Section` (denormalise `instituteId` onto children; do not rely on joins).
- In services, get the tenant ID from `currentInstituteId()` (`common/request-context.ts`), which carries the verified `AuthPrincipal.instituteId`. For setup-data writes with "check, then write" rules use `InstituteTransaction.run()`, which also locks the school row; do not use it for high-volume writes. Never read `instituteId` from request bodies, query strings or route params.
- Every query on a tenant table filters by `instituteId`. Until C1.1 lands, do it explicitly (`where: { id, instituteId }`); `findUnique({ where: { id } })` on tenant tables is a bug.
- Lookups of foreign IDs in a body (e.g. `classId`) must be verified as belonging to the same institute before use (pattern: `school-admin.service.ts` → `academicSessionId` check).
- Unique constraints on tenant tables are composite with `instituteId` (e.g. `@@unique([instituteId, admissionNumber])`).

### 4.3 Permissions (Spec §8)

- Key format: `<area>.<action>` where action ∈ `view, create, edit, delete, approve, export, print, manage` (e.g. `students.view`, `attendance.approve`, `fees.print`). Use extra granular keys only when the spec demands it (e.g. `students.medical.view`, `marks.enter.own`).
- Add keys to `permission-catalog.ts` with a description. Grant them to default role templates in C0.3's `role-templates.ts`.
- Decorate every non-public route with `@RequirePermissions(...)`. Frontend checks are only for hiding UI.
- "Own data" rules (teacher sees assigned classes, parent sees linked children) are enforced **in the service query**, not only by permission keys.

### 4.4 Audit, soft delete, timestamps

- Use the shared `AuditService.record({ action, entityType, entityId, metadata }, tx)`; actor, school and IP come from the request context, and passing `tx` commits the entry with the change. For PATCH metadata use `changedFields(input)`; action names are `<area>.<entity>.<verb>` e.g. `students.student.created`.
- Soft delete (`deletedAt DateTime?` + filtered out by default) for: institutes, users, students, guardians, employees, classes, sections, subjects, fee/finance records, exams, documents. Hard delete only for pure join rows and drafts that never left draft state.
- Financial records are **never** deleted or edited after approval; corrections are reversing entries.
- Every table: `createdAt`, and `updatedAt` where rows are mutable.

### 4.5 API contract

- List endpoints accept `page` (1-based), `pageSize` (≤100, default 20), `search`, `sort` (`field:asc|desc`), plus filters, and return `{ items, total, page, pageSize }`. Define the shared type in `packages/shared` (C0.2).
- Errors: Nest's standard `{ statusCode, message, error }`. Validation errors return 400 with field messages.
- Dates in ISO-8601 UTC; money as **integer minor units** (`amountMinor Int` / `BigInt` if needed) plus the institute's `currency`; never floats.
- Long jobs (bulk vouchers, imports, exports, report PDFs) run in BullMQ and return a job id; the client polls `/api/jobs/:id` or receives a Socket.IO event (C1.5).

### 4.6 Frontend conventions

- **Modals:** always `components/app/AppModal.vue`. **Deletes:** always `DeleteDialog.vue`. Other confirmations: `ConfirmDialog.vue`. Never `window.confirm` or a hand-made overlay.
- **New page:** lazy route (`() => import(...)`), its own skeleton in `components/skeletons/` registered in `index.ts`, and that name in the route's `meta.skeleton`. The page shows the same `<PageSkeleton>` while its data loads.
- **Badges and selects:** `StatusBadge` / `ui/badge` and `AppSelect` / `ui/select`; no native `<select>`.
- Folder layout (created in C0.5):
  ```
  apps/web/src/
    components/ui/        # shadcn-vue generated components (do not hand-edit beyond theming)
    components/app/       # DataTable, PageHeader, EmptyState, ErrorState, ConfirmDialog, FormField…
    features/<area>/      # api.ts (Vue Query hooks), schemas.ts (Zod), views + components for that area
    layouts/              # AppLayout (sidebar/topbar), PublicLayout (marketing), AuthLayout
    lib/                  # api client, permissions helper, formatters
    stores/               # Pinia (auth, ui/theme)
  ```
- Server state only through **TanStack Vue Query** (`useQuery`/`useMutation`, invalidate on success). Pinia only for client state (auth session, theme, sidebar).
- Tables: the shared `DataTable` (TanStack Table, server-side pagination/sort/filter).
- Forms: VeeValidate + Zod schemas (`toTypedSchema`), the same rules as the backend DTO.
- Charts: ECharts (`vue-echarts`). Calendars: FullCalendar (`@fullcalendar/vue3`).
- Every page: `PageHeader` with breadcrumbs, skeleton while loading, `ErrorState` with retry, `EmptyState` with a real next action.
- Route `meta.permissions: string[]` drives both the guard and sidebar visibility (C0.6).
- Theme tokens (Spec §4): primary indigo, secondary slate, background light gray, cards white, success green, warning amber, danger red; light and dark modes.

### 4.7 Testing conventions

- Unit tests (`*.spec.ts`, Jest) for every service rule and guard.
- Integration tests (`*.int-spec.ts`, C0.4) hit a real Postgres schema `school_test`, created by `npm run test:int`, and use helpers to create two institutes and tokens.
- Frontend: Vitest for component/composable logic (C0.5); Playwright end-to-end for critical flows (C15.1).

---

## 5. Chunk map and dependency order

```
Phase 0  Stabilise & foundations ─┬─ C0.1 → C0.2 → C0.3 → C0.4
                                  └─ C0.5 → C0.6 → C0.7
Phase 1  Platform services        C1.1 → C1.2 ; C1.3, C1.4, C1.5, C1.6, C1.7, C1.8  (after Phase 0)
Phase 2  Finish Universal Admin   C2.1 … C2.7   (after C1.x they use)
Phase 3  Public website           C3.1, C3.2
Phase 4  School administration    C4.1 … C4.6
Phase 5  People                   C5.1 … C5.8
Phase 6  Timetable & roster       C6.1, C6.2
Phase 7  Attendance               C7.1 … C7.5
Phase 8  Homework & diary         C8.1, C8.2
Phase 9  Examinations             C9.1 … C9.4
Phase 10 Fees & accounting        C10.1 … C10.6
Phase 11 HR, leave & payroll      C11.1 … C11.4
Phase 12 Role portals & family    C12.1 … C12.7
Phase 13 Notifications delivery   C13.1, C13.2
Phase 14 Reports & analytics      C14.1, C14.2
Phase 15 Hardening & release      C15.1 … C15.5
```

Phases 5–11 mostly depend on Phase 4 (classes/sections/subjects, roles) and Phase 1 services (storage, PDF, queue, notifications). Within a phase, follow the listed order unless the chunk says otherwise.

### Summary table

| ID | Title | Depends on | Status |
| --- | --- | --- | --- |
| C0.0 | **Urgent:** stop exposing app tables through Supabase's Data API | — | [x] done (a01b714) |
| C0.1 | Fix schema drift: migrate classes/sections/subjects, reseed permissions | — | [x] done (a01b714) |
| C0.2 | Typed school-admin API, shared pagination, AuditService, sections, soft delete | C0.1 | [x] done (2026-12-22) |
| C0.3 | Permission catalog v2 + default role templates for all 8 school roles | C0.2 | [x] done |
| C0.4 | Integration test harness + cross-tenant test template | C0.2 | [ ] todo |
| C0.5 | Frontend foundation: shadcn-vue, theme/dark mode, layouts, shared components | — | [~] in progress |
| C0.6 | Permission-aware routing & navigation; remove placeholder pages | C0.3, C0.5 | [ ] todo |
| C0.7 | Realistic development seed data (demo school with every role) | C0.3 | [ ] todo |
| C1.1 | Prisma tenant-scoping extension | C0.4 | [ ] todo |
| C1.2 | Postgres row-level security for tenant tables | C1.1 | [ ] todo |
| C1.3 | File storage service (Supabase S3) + secure upload/download | C0.4 | [ ] todo |
| C1.4 | Email service + password reset + email verification | C0.4 | [ ] todo |
| C1.5 | Redis, BullMQ workers, job status API, Socket.IO gateway | C0.4 | [ ] todo |
| C1.6 | Branded document/PDF engine | C1.3, C1.5 | [ ] todo |
| C1.7 | Notification core: in-app center, events, preferences | C1.5 | [ ] todo |
| C1.8 | Export framework (CSV, Excel, PDF, print) | C1.5, C1.6 | [ ] todo |
| C2.1 | Plan limits: usage metering and enforcement | C0.3 | [ ] todo |
| C2.2 | Subscription history, invoices, manual payments, coupons | C2.1, C1.6 | [ ] todo |
| C2.3 | Payment provider integration + payment settings | C2.2 | [ ] todo |
| C2.4 | Platform users & platform roles | C0.6 | [ ] todo |
| C2.5 | Global announcements | C1.7 | [ ] todo |
| C2.6 | Support tickets | C1.3, C1.7 | [ ] todo |
| C2.7 | Platform dashboard v2: revenue, MRR, usage analytics, system health | C2.2 | [ ] todo |
| C3.1 | Public marketing site | C0.5 | [ ] todo |
| C3.2 | Registration v2: logo upload, plan choice, contact form | C3.1, C1.3 | [ ] todo |
| C4.1 | School settings & branding UI | C0.6, C1.3 | [ ] todo |
| C4.2 | Campuses & academic sessions UI | C0.6 | [ ] todo |
| C4.3 | Classes, sections, subjects UI | C4.2 | [ ] todo |
| C4.4 | Roles & permissions editor | C0.6 | [ ] todo |
| C4.5 | School users: invite, roles, deactivate | C4.4, C1.4 | [ ] todo |
| C4.6 | Document template customisation | C1.6, C4.1 | [ ] todo |
| C5.1 | Students core: admission, profile, admission numbers | C4.3 | [ ] todo |
| C5.2 | Guardians, emergency contacts, medical (restricted) | C5.1 | [ ] todo |
| C5.3 | Student photos & documents | C5.1, C1.3 | [ ] todo |
| C5.4 | Enrollment, promotion, transfer, withdrawal, history | C5.1 | [ ] todo |
| C5.5 | Bulk student import (CSV/Excel) | C5.2, C1.5 | [ ] todo |
| C5.6 | Employees & teachers core | C4.5 | [ ] todo |
| C5.7 | Teaching assignments (class/subject teachers) | C5.6, C4.3 | [ ] todo |
| C5.8 | Student & employee ID cards | C5.3, C5.6, C4.6 | [ ] todo |
| C6.1 | Periods, rooms, weekly timetable, conflict detection | C5.7 | [ ] todo |
| C6.2 | Availability, substitutions, duties, daily roster | C6.1 | [ ] todo |
| C7.1 | Student attendance (class-wise, statuses, finalise) | C5.4 | [ ] todo |
| C7.2 | Staff attendance | C5.6 | [ ] todo |
| C7.3 | Attendance corrections & approval workflow | C7.1, C7.2 | [ ] todo |
| C7.4 | Attendance reports & absence notifications | C7.3, C1.7, C1.8 | [ ] todo |
| C7.5 | Device bridge: QR, RFID, biometric | C7.1, C7.2 | [ ] todo |
| C8.1 | Homework, assignments, materials, submissions | C5.7, C1.3 | [ ] todo |
| C8.2 | Daily class diary | C5.7 | [ ] todo |
| C9.1 | Exam setup, schedules, date sheets, rooms, invigilators | C6.1 | [ ] todo |
| C9.2 | Question bank & question papers | C9.1, C1.3 | [ ] todo |
| C9.3 | Marks entry, approval, grading schemes | C9.1 | [ ] todo |
| C9.4 | Results publishing, merit lists, report cards | C9.3, C4.6 | [ ] todo |
| C10.1 | Fee heads, structures, discounts, scholarships, fines | C5.4 | [ ] todo |
| C10.2 | Fee vouchers (bulk, branded PDF) | C10.1, C4.6, C1.5 | [ ] todo |
| C10.3 | Fee payments, receipts, balances | C10.2 | [ ] todo |
| C10.4 | Chart of accounts & double-entry ledger with approvals | C10.3 | [ ] todo |
| C10.5 | Income, expenses, cashbook, bank accounts | C10.4 | [ ] todo |
| C10.6 | Financial statements & AR/AP | C10.5 | [ ] todo |
| C11.1 | Departments/designations, leave types, applications, balances | C5.6 | [ ] todo |
| C11.2 | Salary structures, allowances, deductions, advances, loans | C5.6 | [ ] todo |
| C11.3 | Payroll runs, approval, salary slips, ledger posting | C11.2, C10.4, C4.6 | [ ] todo |
| C11.4 | Employee performance records | C5.6 | [ ] todo |
| C12.1 | Portal framework & role dashboards | C0.6 | [ ] todo |
| C12.2 | Teacher portal | C12.1, C6.2, C7.1, C8.1, C8.2, C9.3 | [ ] todo |
| C12.3 | Parent accounts & parent portal | C12.1, C5.2, C7.4, C8.2, C9.4, C10.3 | [ ] todo |
| C12.4 | Student portal | C12.1, C8.1, C9.4 | [ ] todo |
| C12.5 | Principal, head teacher, accountant, receptionist dashboards | C12.1 | [ ] todo |
| C12.6 | Complaints & suggestions workflow | C12.3, C1.7 | [ ] todo |
| C12.7 | Teacher–parent messages & parent-teacher meetings | C12.2, C12.3 | [ ] todo |
| C13.1 | Email/SMS/push delivery + preference enforcement | C1.7, C1.4 | [ ] todo |
| C13.2 | Wire all spec notification events | C13.1 and the source modules | [ ] todo |
| C14.1 | Report catalogue (all §22 reports) | C1.8 + source modules | [ ] todo |
| C14.2 | School admin dashboard with live metrics & charts | C7.4, C10.3, C9.1 | [ ] todo |
| C15.1 | End-to-end tests for critical flows | Phases 4–12 | [ ] todo |
| C15.2 | Security review & hardening | C1.2 | [ ] todo |
| C15.3 | Accessibility & responsive QA | Phases 3–12 | [ ] todo |
| C15.4 | Performance & load | Phases 7–10 | [ ] todo |
| C15.5 | Operations: backups, monitoring, deployment runbook | — | [ ] todo |

---

## 6. The chunks

Each chunk lists: **Spec** sections · **Depends on** · **Touches** (main paths, for avoiding clashes) · **Build** · **Done when** · **Not in this chunk**.

---

### Phase 0 — Stabilise and lay foundations

#### C0.0 — Urgent: stop exposing app tables through Supabase's Data API
- **Status:** [x] done (2026-12-22). Owner chose option 1. `.env` now ends `?schema=school`; migrations applied to `school`; all existing rows (2 users, 25 permissions, plan, settings, 23 refresh tokens, 52 audit rows) copied with matching counts; the 18 old `public` tables and 3 enums moved (not dropped) to `public_backup_20261222`, with access revoked from `anon`/`authenticated`. Verified: both roles have no USAGE on `school` or the backup schema, no drift, admin login returns 200.
- **Spec:** §3, §24 · **Depends on:** — · **Touches:** `.env`, `.env.example`, possibly a new migration
- **Found:** 2026-12-22 while verifying C0.1. `DATABASE_URL` in `.env` has no `?schema=school`, so Prisma created every table in `public`. On Supabase, `public` is served by the Data API, and the check below returned `true` for both `User` and `RefreshToken`: **anyone holding the project's public anon key can read users' emails and password hashes and refresh-token hashes** (RLS is off; there are 0 institutes, so the exposed data today is the platform admin account(s), permissions, plans and settings).
  ```sql
  select has_table_privilege('anon', 'public."User"', 'SELECT'),
         has_table_privilege('anon', 'public."RefreshToken"', 'SELECT');
  ```
- **Options (pick one):**
  1. **Recommended:** add `?schema=school` to `DATABASE_URL`, run `npm run db:deploy` and `npm run db:seed` (creates everything in `school`, which `anon` cannot reach), then drop the app tables from `public`. Re-create the bootstrap admin via the seed.
  2. Keep `public` but revoke Data API access: `revoke all on all tables in schema public from anon, authenticated;` plus `alter default privileges in schema public revoke all on tables from anon, authenticated;` (must be repeated if Supabase re-grants).
  3. Keep `public` and enable RLS on every app table with no policies (Prisma's `postgres` role bypasses RLS; Data API roles see nothing).
- **Done when:** the SQL above returns `false`/`false` (or RLS blocks reads), the app still logs in, and `.env.example`/README describe the chosen setup.

#### C0.1 — Fix schema drift: migrate classes/sections/subjects, reseed permissions
- **Status:** [x] done (a01b714). Migration `20261222120000_c0_1_academic_structure`. Verified: drift check exit 0, `migrate status` up to date, 25/25 permissions, `SchoolClass`/`Section`/`Subject` queryable, API boots, unit tests for the delete rules. Extra over the original scope: composite FK `Section(classId, instituteId)` → `SchoolClass(id, instituteId)`, and deletes blocked by `RESTRICT` now return **409** instead of 500 (`school-admin.service.ts`). Not verified over HTTP as a school admin because the database has no school yet (C0.7 adds a demo school).
- **Spec:** §3, §11, §23 · **Depends on:** — · **Touches:** `apps/api/prisma/*`, `prisma/seed.ts`
- **Build**
  1. Add `instituteId` (+ relation, + `@@index([instituteId])`) to `Section`; make its unique `@@unique([instituteId, classId, code])`.
  2. Add `deletedAt DateTime?` to `SchoolClass`, `Section`, `Subject`, `Campus`, `AcademicSession`.
  3. Change `onDelete: Cascade` from `Institute` to `Restrict` on tenant tables (institutes are soft-deleted; cascading would wipe a school's history).
  4. `npm run db:migrate -- --name c0_1_academic_structure` → commit the migration → `npm run db:deploy`.
  5. Seed: upsert every catalog permission; **backfill** the School Admin system role of every existing institute with any non-`platform.*` permission it lacks (registration only grants what existed at sign-up time).
- **Done when:** `prisma migrate diff --from-schema-datasource … --to-schema-datamodel …` is empty; the 3 tables exist in Supabase `school` schema; `GET /api/school-admin/classes` returns `[]` instead of a 500; `Permission` row count equals the catalog length.
- **Not in this chunk:** endpoint changes (C0.2).

#### C0.2 — Typed school-admin API, shared pagination, AuditService, sections, soft delete
- **Status:** [x] done (2026-12-22). Everything moved from `/api/school-admin/*` to `/api/academics/{campuses,sessions,classes,classes/:classId/sections,subjects}`; only `/api/school-admin/settings` stays (the web app used none of the old URLs). Extra over the original scope: unique codes/names apply to live rows only and the database allows one live current session per school (partial indexes), and setup writes lock the school row so checks are race-safe. Verified with 46 unit tests and 23 live checks against Supabase, including cross-tenant access. Permissions still use the single `school.settings.manage` key until C0.3.
- **Spec:** §3, §11, §24, §25.4–5 · **Depends on:** C0.1 · **Touches:** `modules/institutes/school-admin.*`, new `common/audit/*`, `common/pagination/*`, `packages/shared`
- **Build**
  1. `common/pagination/pagination-query.dto.ts` (`page`, `pageSize`, `search`, `sort`) + `paginate()` helper returning `{ items, total, page, pageSize }`; the matching `Paginated<T>` type in `packages/shared`.
  2. `common/audit/audit.service.ts` (`AuditModule`, global): `record({ action, entityType, entityId, metadata })` reading actor/institute/IP from the request context. Replace the private `audit()` helpers in `school-admin.service.ts` and `platform-admin.service.ts`.
  3. Split `school-admin` into a new `modules/academics/` module with typed DTOs: `UpdateSchoolSettingsDto`, `CreateCampusDto`/`UpdateCampusDto`, `CreateAcademicSessionDto`/`Update…`, `CreateClassDto`/`Update…`, `CreateSectionDto`/`Update…`, `CreateSubjectDto`/`Update…`. Keep the existing URLs working or update the web client in the same commit.
  4. Add **update** (PATCH) for every resource and **section** CRUD (`/api/academics/classes/:classId/sections`).
  5. Replace hard deletes with soft delete; refuse to delete a session/class that has dependants (return 409 with a clear message).
  6. Session rules: `endsAt > startsAt`; sessions in one institute must not overlap; exactly one `isCurrent` per institute (transaction).
  7. ~~Fix registration timeouts~~ — done early on 2026-12-22 (batched transaction in `registerInstitute`, 15 s default for interactive transactions in `PrismaService`).
- **Done when:** Swagger shows typed request bodies for all academics endpoints; unknown fields return 400; every list endpoint paginates; all writes produce audit rows; unit tests cover overlap/current-session/dependants rules.
- **Not in this chunk:** UI (C4.2, C4.3).

#### C0.3 — Permission catalog v2 + default role templates
- **Status:** [x] done (2026-12-23). 143 school keys come from `permissionAreas`, and `PermissionKey` makes a mistyped `@RequirePermissions` a compile error. Academics routes use `campuses.*`, `sessions.*`, `classes.*` (sections too) and `subjects.*`. Decisions: actions never imply each other; parents and students hold only `portal.*` keys (plus announcements and notifications), never the staff keys, so guard their endpoints with `portal.*`; `attendance.mark` → `attendance.create` and `fees.collect` → `payments.create` were renamed in place. `npm run db:seed` (`sync-permissions.ts`) adds new keys and missing roles and grants **new** keys to existing roles, but never hands back a key a school removed. Run the seed when deploying, before the new API serves traffic.
- **Spec:** §1, §8 · **Depends on:** C0.2 · **Touches:** `modules/auth/permission-catalog.ts`, new `modules/auth/role-templates.ts`, `auth.service.ts` (registration), `prisma/seed.ts`
- **Build**
  1. Restructure the catalog as `{ area, actions[] }` generating `<area>.<action>` keys for all areas in this plan: `dashboard, school.settings, campuses, sessions, classes, subjects, users, roles, students, students.medical, guardians, employees, timetable, attendance, homework, diary, exams, questions, marks, results, fees, vouchers, payments, accounts, expenses, payroll, leave, complaints, announcements, notifications, reports, documents` with the 8 spec actions where meaningful. Keep existing keys working (or migrate them).
  2. `role-templates.ts`: system role templates for `SCHOOL_ADMIN, PRINCIPAL, HEAD_TEACHER, TEACHER, ACCOUNTANT, RECEPTIONIST, PARENT, STUDENT` with their permission sets (e.g. TEACHER: `attendance.view/create/edit` but **not** `attendance.delete`; ACCOUNTANT: `vouchers.create/print` but **not** `marks.edit`; PARENT/STUDENT: only self/child-scoped view keys).
  3. Registration creates **all 8 system roles** for the new institute (only School Admin assigned to the registrant). Seed backfills them for existing institutes.
  4. `/api/auth/me` returns the caller's effective `permissions: string[]` (needed by C0.6).
- **Done when:** a new registration has 8 roles; `/auth/me` lists permissions; unit tests assert the two spec examples (teacher cannot delete finalised attendance; accountant cannot edit marks) at the permission level.

#### C0.4 — Integration test harness + cross-tenant test template
- **Status:** [ ] todo
- **Spec:** §3, §25.18 · **Depends on:** C0.2 · **Touches:** `apps/api/test/*`, `apps/api/package.json`, root `package.json`
- **Build**
  1. `npm run test:int` (root + api): sets `DATABASE_URL` to the same Supabase DB with `?schema=school_test`, runs `prisma migrate reset --force --skip-seed` on that schema, then Jest with `--testMatch **/*.int-spec.ts`.
  2. `test/helpers.ts`: `createInstitute()`, `createUserWithRole(instituteId, roleKey)`, `tokenFor(user)`, `request()` (supertest against a Nest app built from `AppModule`).
  3. `test/templates/tenant-isolation.int-spec.ts`: the reusable pattern — create school A and B, create a resource in A, assert that B's admin gets 404 on read/update/delete and that A's list never contains B's rows.
  4. Apply the template to campuses, sessions, classes, sections, subjects.
- **Done when:** `npm run test:int` passes locally and leaves `school` (dev) data untouched; docs in this file's §4.7 are accurate.

#### C0.5 — Frontend foundation
- **Status:** [~] in progress (2026-12-23). Done: shadcn-vue (Tailwind 3 `new-york` files; the CLI's newest output uses Tailwind 4 `w-(--x)` syntax, which must become `w-[--x]`), light and dark tokens, `layouts/AppLayout.vue`, toasts, lazy routes with one skeleton per page, all existing pages migrated, and `components/app/`: `AppModal`, `ConfirmDialog`, `DeleteDialog`, `AppSelect`, `StatusBadge`, `PageHeader`, `StatCard`, `FormField`, `SearchInput`, `TablePagination`, `EmptyState`, `ErrorState`. Remaining: dark-mode toggle, VeeValidate, TanStack `DataTable`, ECharts, FullCalendar, `Drawer`/`MoneyText`/`DateText`, Vue Query defaults, Vitest.
- **Spec:** §2, §4, §25.6–7, §25.16 · **Depends on:** — (can start in parallel with C0.1) · **Touches:** `apps/web/*` (package.json, tailwind config, `src/components`, `src/layouts`, `src/lib`, `src/main.ts`, `DashboardView.vue`)
- **Build**
  1. Install and configure **shadcn-vue** (Tailwind CSS variables), **VeeValidate** + `@vee-validate/zod`, **@tanstack/vue-table**, **vue-echarts + echarts**, **@fullcalendar/vue3** (+ daygrid/timegrid/interaction), **vue-sonner** (toasts), **Vitest** + `@vue/test-utils`.
  2. Theme tokens per Spec §4 in CSS variables; **dark mode** toggle (class strategy, persisted in a `ui` Pinia store, respects system preference).
  3. `layouts/AppLayout.vue`: collapsible sidebar (remembers state; drawer on mobile), top bar with breadcrumbs, global search box (wired in C14.x; until then hidden), notification bell (hidden until C1.7), profile dropdown (profile, theme, sign out, sign out everywhere). Migrate the current `DashboardView.vue` shell into it.
  4. `components/app/`: `PageHeader`, `DataTable` (server pagination, sorting, column filters, row actions, skeleton rows, empty state), `FormField` wrappers, `ConfirmDialog`, `Drawer`, `EmptyState`, `ErrorState`, `StatCard`, `StatusBadge`, `MoneyText`, `DateText`.
  5. Vue Query: global `QueryClient` with sensible defaults; Axios error → toast mapping in `lib/api.ts`.
  6. Refactor **one** existing platform screen (e.g. `PlatformInstitutesView`) onto `DataTable` + `PageHeader` as the reference implementation.
- **Done when:** light/dark both look right on desktop/tablet/mobile widths; the reference screen paginates/sorts/filters via the API; Vitest runs with at least the DataTable and ConfirmDialog tested; `npm run build` passes.

#### C0.6 — Permission-aware routing & navigation; remove placeholder pages
- **Status:** [ ] todo
- **Spec:** §1, §8, §25.2–3 · **Depends on:** C0.3, C0.5 · **Touches:** `apps/web/src/router.ts`, `layouts/AppLayout.vue`, `lib/permissions.ts`, delete `views/ModulePage.vue`
- **Build**
  1. Auth store holds `permissions` from `/auth/me`; `can(key)` helper + `v-can` directive.
  2. Route `meta.permissions`; guard redirects to a 403 page when missing.
  3. Sidebar built from a single nav config filtered by permissions **and** by "feature built" (no entry for unbuilt modules).
  4. Delete `ModulePage.vue` and the `/:module(...)` placeholder route.
  5. Workspace switcher for users with several institutes (uses existing institute-choice login flow).
- **Done when:** a teacher-role user sees only teacher items; there is no link anywhere to an unbuilt page; manual URL entry to a forbidden page shows 403.

#### C0.7 — Realistic development seed data
- **Status:** [ ] todo
- **Spec:** §25.15 · **Depends on:** C0.3 · **Touches:** `prisma/seed.ts`, new `prisma/seed/*.ts`
- **Build**
  1. `npm run db:seed -- --demo` (or `SEED_DEMO=true`) creates one ACTIVE demo school ("Demo Public School") with a campus, current session, classes 1–10 with sections A/B, core subjects, and one user per role (emails `*@demo.school.test`, password from env `DEMO_USER_PASSWORD`, never hardcoded).
  2. Each later chunk **extends** the demo seed with realistic data for its module (students, attendance, fees…). Seed must be idempotent.
- **Done when:** running the demo seed twice gives the same data; every role can log in; README documents the flag.

---

### Phase 1 — Platform services (shared building blocks)

#### C1.1 — Prisma tenant-scoping extension
- **Status:** [ ] todo
- **Spec:** §3, §23, §24 · **Depends on:** C0.4 · **Touches:** `database/prisma.service.ts`, new `database/tenant-prisma.ts`, `common/tenant-context*`
- **Build:** A Prisma client extension (`$extends` query hook) that, for models in a `TENANT_MODELS` list, injects `instituteId` from `tenantContext` into `where` of reads/updates/deletes and into `data` of creates; throws if a tenant model is queried with no tenant context (except from an explicit `prisma.$platform` escape hatch used by platform-admin code and jobs that set context manually). Soft-delete filter (`deletedAt: null`) for models in `SOFT_DELETE_MODELS`.
- **Done when:** existing services work unchanged; a unit test proves a tenant-model query without context throws; tenant isolation int-tests still pass.

#### C1.2 — Postgres row-level security for tenant tables
- **Status:** [ ] todo
- **Spec:** §3 ("backend and database levels"), §24 · **Depends on:** C1.1 · **Touches:** new migration, `database/*`
- **Build:** Migration enabling RLS on every tenant table with policy `institute_id = current_setting('app.institute_id', true)::uuid OR current_setting('app.bypass_rls', true) = 'on'`. Prisma calls for tenant requests run inside a transaction that first executes `select set_config('app.institute_id', $1, true)`. Platform code sets `app.bypass_rls`. Document the pattern.
- **Done when:** an int-test using raw SQL with a different `app.institute_id` cannot see another school's rows; performance smoke test shows no major regression.

#### C1.3 — File storage service + secure upload/download
- **Status:** [ ] todo
- **Spec:** §2, §9, §24 ("File Validation", "Secure File Access") · **Depends on:** C0.4 · **Touches:** new `modules/files/*`, `.env.example`
- **Build:** `StorageService` interface + S3 implementation (`@aws-sdk/client-s3`, Supabase S3 endpoint, private bucket). `File` model (`instituteId`, `ownerType`, `ownerId`, `key`, `mime`, `size`, `sha256`, `uploadedById`, `deletedAt`). Upload endpoint with size limits per purpose, MIME sniffing (not just extension), image re-encoding for photos/logos, optional virus-scan hook. Download only through `GET /api/files/:id` which checks tenant + permission + owner rules, then redirects to a **short-lived signed URL**. Env: `S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY`.
- **Done when:** upload/download works against Supabase Storage; a user from another school gets 404; wrong MIME is rejected; int-tests cover these.

#### C1.4 — Email service + password reset + email verification
- **Status:** [ ] todo
- **Spec:** §21 (email channel), §24 · **Depends on:** C0.4 · **Touches:** new `modules/mail/*`, `modules/auth/*`, web `LoginView`, new reset/verify views
- **Build:** `MailService` interface (SMTP via Nodemailer or a provider such as Resend; dev mode logs to console). Templated emails. Password reset (single-use hashed token, 30-min expiry, revokes all sessions on success). Email verification for new accounts and invited users. Rate-limit both endpoints.
- **Done when:** reset and verify flows work end to end in dev; tokens cannot be reused; tests cover expiry/reuse.

#### C1.5 — Redis, BullMQ workers, job status API, Socket.IO gateway
- **Status:** [ ] todo
- **Spec:** §2 · **Depends on:** C0.4 · **Touches:** new `modules/jobs/*`, `modules/realtime/*`, `.env.example` (`REDIS_URL`)
- **Build:** `BullModule.forRootAsync` with `REDIS_URL` (TLS). Queues: `documents`, `imports`, `exports`, `notifications`, `scheduled`. Worker process entry (`npm run worker`) — runs in the same codebase. `Job` table mirroring status for tenant-safe `GET /api/jobs/:id`. Socket.IO gateway authenticating the access token on connect, joining rooms `user:<id>` and `institute:<id>`, emitting `job.updated` and `notification.created`. Graceful behaviour when Redis is down (API still serves reads; job endpoints return 503).
- **Done when:** a sample job runs and its progress reaches the browser; README documents Redis setup.

#### C1.6 — Branded document/PDF engine
- **Status:** [ ] todo
- **Spec:** §7 (document branding), §18, §19 · **Depends on:** C1.3, C1.5 · **Touches:** new `modules/documents/*`
- **Build:** HTML templates (Handlebars or Vue SSR) + headless Chromium (Playwright) rendering to PDF in the `documents` queue. Every template receives `branding` (logo, name, slogan, address, contact, registration number, theme colour). `DocumentTemplate` model per institute & type (`FEE_VOUCHER, SALARY_SLIP, STUDENT_ID_CARD, EMPLOYEE_ID_CARD, REPORT_CARD, CERTIFICATE, ADMISSION_FORM`) with default templates. Generated PDFs stored via C1.3.
- **Done when:** a sample branded PDF renders with the school's logo/colours and downloads through the secure file endpoint.

#### C1.7 — Notification core: in-app center, events, preferences
- **Status:** [ ] todo
- **Spec:** §21 · **Depends on:** C1.5 · **Touches:** new `modules/notifications/*`, web `layouts/AppLayout.vue` (bell)
- **Build:** `Notification` (`instituteId`, `userId`, `type`, `title`, `body`, `link`, `readAt`), `NotificationPreference` (`userId`, `type`, `channel`, `enabled`). Internal `NotificationsService.notify(event)` API that modules call; it fans out per recipient and per enabled channel via the `notifications` queue. In-app delivery + Socket.IO push. Web: bell with unread count, dropdown, "mark all read", full notifications page, preferences page. Email/SMS/push channel adapters arrive in C13.1.
- **Done when:** a test event creates in-app notifications that appear live; preferences toggle delivery.

#### C1.8 — Export framework
- **Status:** [ ] todo
- **Spec:** §22 · **Depends on:** C1.5, C1.6 · **Touches:** new `modules/exports/*`, web `DataTable` export menu
- **Build:** Given a list endpoint's query + column definitions, produce CSV (streamed), Excel (`exceljs`), PDF (via C1.6) or a print-friendly HTML view. Large exports run as jobs. Requires the `<area>.export` / `<area>.print` permission. Audited.
- **Done when:** the reference DataTable (C0.5) exports all four formats with current filters applied.

---

### Phase 2 — Finish the Universal Admin module

#### C2.1 — Plan limits: usage metering and enforcement
- **Spec:** §6 (limits), §7 ("subject to platform subscription limits") · **Depends on:** C0.3
- **Build:** `UsageService` computing students/teachers/campuses/storage per institute (cached). Per-institute limit overrides (`InstituteLimitOverride`). Enforcement in create paths (campuses now; students/employees/files when they land — each later chunk calls `usage.assertCanAdd(kind)`). Feature flags from `Plan.features` gate modules (`requireFeature('finance')` guard). Platform UI: limits & usage panel on institute detail; school UI: usage meter in settings.
- **Done when:** creating beyond a limit returns a clear 403; overrides work; tests cover both.

#### C2.2 — Subscription history, invoices, manual payments, coupons
- **Spec:** §6 · **Depends on:** C2.1, C1.6
- **Build:** `SubscriptionEvent` history (plan changes, renewals, status changes), `PlatformInvoice` (number sequence, line items, tax, status), `PlatformPayment` (manual entry: method, reference, received date), `Coupon` (percent/fixed, validity, max uses, plan restriction) applied at invoice time. Invoice PDF via C1.6. Scheduled job marks overdue invoices and expiring trials (`scheduled` queue).
- **Done when:** admin can issue an invoice, apply a coupon, record a payment, and see full history; expiring subscriptions are listed.

#### C2.3 — Payment provider integration + payment settings
- **Spec:** §6 (payment settings) · **Depends on:** C2.2 · **Open question:** provider choice (see §9 Q2)
- **Build:** `PaymentProvider` interface; first implementation for the chosen provider (checkout link + webhook with signature verification + idempotency). Platform "Payment settings" page (keys stored encrypted at rest; secrets never sent to the browser).
- **Done when:** a test-mode payment marks an invoice paid via webhook.

#### C2.4 — Platform users & platform roles
- **Spec:** §6 (platform users) · **Depends on:** C0.6
- **Build:** Invite/deactivate platform admins; platform roles (e.g. Owner, Support, Billing) using platform-scoped `Role` rows (`instituteId = null`); `PermissionsGuard` uses platform role permissions instead of the blanket `isPlatformAdmin` shortcut.
- **Done when:** a Support platform user can view institutes but cannot change plans.

#### C2.5 — Global announcements
- **Spec:** §6, §21 ("New Announcement") · **Depends on:** C1.7
- **Build:** Platform → all schools / selected schools / selected roles; schedule & expiry; shown as banner + notification. (School-level announcements are added to the same module in C12.1.)

#### C2.6 — Support tickets
- **Spec:** §6 · **Depends on:** C1.3, C1.7
- **Build:** Schools open tickets (subject, category, priority, attachments); threaded replies; status (Open, Pending, Resolved, Closed); platform assignment; notifications both ways.

#### C2.7 — Platform dashboard v2
- **Spec:** §6 dashboard · **Depends on:** C2.2
- **Build:** Real totals: institutes by status, trial institutes, total students/teachers (from C2.1 usage), total revenue, MRR, pending payments, subscription expirations, recent registrations, platform activity feed; ECharts trends. System health page: API/DB/Redis/queue/storage checks, queue depths, error counts.
- **Done when:** every number is computed from the DB and matches a manual SQL check.

---

### Phase 3 — Public website

#### C3.1 — Public marketing site
- **Spec:** §5 · **Depends on:** C0.5 · **Touches:** `apps/web/src/layouts/PublicLayout.vue`, `features/marketing/*`, router
- **Build:** Pages Home, Features, Modules, Pricing (plans from `GET /api/auth/plans`, monthly/yearly toggle, comparison table), About, Contact, plus Login/Register entry points. Sections: hero, product overview, features, testimonials (clearly marked sample content until real ones exist), FAQs, CTAs, footer. SEO meta tags, responsive, dark mode.
- **Done when:** all pages render at all breakpoints; every CTA leads to a working page.

#### C3.2 — Registration v2 + contact form
- **Spec:** §5 · **Depends on:** C3.1, C1.3
- **Build:** Add logo upload (C1.3, pre-auth upload token), plan selection cards, VeeValidate validation mirroring the DTO, success page explaining approval vs trial (from platform settings). Contact form stores `Lead` rows (platform view) with rate limiting + honeypot.

---

### Phase 4 — School administration

#### C4.1 — School settings & branding UI
- **Spec:** §7 Institute settings · **Depends on:** C0.6, C1.3
- **Build:** Schema: add `registrationNumber`, `language`, `themeColor`, `contactEmail`/`contactPhone` (if different), `documentFooter`. Settings page sections: profile, contact, localisation (currency, timezone, language), branding (logo upload with preview, theme colour applied to the school's UI), current academic session pointer. Usage meter (C2.1).

#### C4.2 — Campuses & academic sessions UI
- **Spec:** §3, §11 · **Depends on:** C0.6
- **Build:** DataTable pages with create/edit drawers, soft delete with confirmation, "set as current session" action.

#### C4.3 — Classes, sections, subjects UI
- **Spec:** §11 · **Depends on:** C4.2
- **Build:** Classes per session (filter by session/campus), capacity, sort order; sections inline per class; subjects catalogue with category; "copy classes from previous session" action for new sessions.

#### C4.4 — Roles & permissions editor
- **Spec:** §8 · **Depends on:** C0.6
- **Build:** List system + custom roles; create/edit custom roles; permission matrix grouped by area × action; system roles' permission sets editable but roles not deletable; guard against removing the last School Admin's `roles.manage`.

#### C4.5 — School users
- **Spec:** §7, §8 · **Depends on:** C4.4, C1.4
- **Build:** Invite by email (creates membership + pending user, verification email), assign/revoke roles (multiple roles per user), deactivate/reactivate (revokes sessions), reset password link. Directory with filters by role/status.

#### C4.6 — Document template customisation
- **Spec:** §7 (customise vouchers, slips, ID cards, report cards, certificates, admission forms) · **Depends on:** C1.6, C4.1
- **Build:** Per document type: choose layout variant, toggle fields, custom header/footer text, signature images, colours; live preview with sample data; reset to default.

---

### Phase 5 — People

#### C5.1 — Students core
- **Spec:** §9 · **Depends on:** C4.3
- **Build:** `Student` (instituteId, admissionNumber unique per institute, names, DOB, gender, blood group, address, admission date, status ACTIVE/WITHDRAWN/TRANSFERRED/GRADUATED, previousSchool, deletedAt). Configurable admission-number format per institute (prefix + year + sequence, concurrency-safe). `Admission` application flow: Registration (pending) → Admitted. Student list (search, filter by class/section/status), profile page with tabs. Plan limit check (C2.1).
- **Done when:** admit → appears in class lists; duplicate admission numbers impossible under concurrent requests (test).

#### C5.2 — Guardians, emergency contacts, medical (restricted)
- **Spec:** §9, §17 (multiple children) · **Depends on:** C5.1
- **Build:** `Guardian` (instituteId, name, relation, phones, email, CNIC/ID, occupation, optional `userId` for portal) with many-to-many `StudentGuardian` (isPrimary, canPickUp). Emergency contacts. `StudentMedical` in a separate table readable only with `students.medical.view`; every read audited.

#### C5.3 — Student photos & documents
- **Spec:** §9 · **Depends on:** C5.1, C1.3
- **Build:** Photo upload/crop; document list (birth certificate, previous results, etc.) with types, expiry, verification flag.

#### C5.4 — Enrollment, promotion, transfer, withdrawal, history
- **Spec:** §9, §11 ("historical records must remain available") · **Depends on:** C5.1
- **Build:** `Enrollment` (student, session, class, section, rollNumber, status, startDate, endDate). Bulk promotion wizard (session → next session, class mapping, exclude/hold back students). Section transfer, inter-campus transfer, withdrawal (reason, date, leaving certificate via C1.6), all creating history rows. Capacity enforcement with override permission.

#### C5.5 — Bulk student import
- **Spec:** §9 · **Depends on:** C5.2, C1.5
- **Build:** Downloadable CSV/Excel template; upload → validation job → preview with row-level errors → confirm import (creates students, guardians, enrollments in one transaction per row batch) → downloadable error report. Idempotent re-upload by admission number.

#### C5.6 — Employees & teachers core
- **Spec:** §10, §20 · **Depends on:** C4.5
- **Build:** `Employee` (instituteId, employeeCode unique, type TEACHING/NON_TEACHING, department, designation, joining date, status, optional `userId`), qualifications, experience, documents (C1.3). Department & designation master data (shared with C11.1 — create here). Plan limit for teachers.

#### C5.7 — Teaching assignments
- **Spec:** §10, §11, §16 · **Depends on:** C5.6, C4.3
- **Build:** Class teacher per section per session; subject teacher per section+subject per session; `ClassSubject` (which subjects each class studies, periods/week). These assignments drive "teacher sees only assigned classes/students" rules everywhere.

#### C5.8 — Student & employee ID cards
- **Spec:** §7, §9, §10 · **Depends on:** C5.3, C5.6, C4.6
- **Build:** Single and bulk (per class) ID card PDFs with photo, QR code (used by C7.5), validity.

---

### Phase 6 — Timetable and daily roster

#### C6.1 — Periods, rooms, weekly timetable, conflict detection
- **Spec:** §12 · **Depends on:** C5.7
- **Build:** `PeriodTemplate` (per campus: day pattern, periods with times, breaks), `Room`, `TimetableEntry` (session, section, day, period, subject, teacher, room). Server-side conflict detection (teacher double-booked, room double-booked, section double-booked, teacher not assigned to subject) with DB unique constraints as the last line of defence. Editor grid per section (drag & drop), teacher view, room view (FullCalendar timegrid). Free-period finder.
- **Done when:** conflicting saves are rejected with a clear message; tests cover all conflict types.

#### C6.2 — Availability, substitutions, duties, daily roster
- **Spec:** §12, §16 · **Depends on:** C6.1
- **Build:** Teacher availability/unavailability; when a teacher is on leave (C11.1) or marked absent, suggest substitutes who are free that period; `Substitution` records. `Duty` (assembly, break, exam, other) assignments with dates. Teacher daily roster page combining timetable, substitutions and duties.

---

### Phase 7 — Attendance

#### C7.1 — Student attendance
- **Spec:** §13 · **Depends on:** C5.4
- **Build:** `AttendanceRecord` (instituteId, date, studentId, enrollmentId, status PRESENT/ABSENT/LATE/HALF_DAY/LEAVE/EXCUSED, minutesLate, source MANUAL/QR/RFID/BIOMETRIC, markedById, finalisedAt). Class-wise marking screen (default all present, quick toggles, bulk set), save draft, **finalise** (after which only corrections via C7.3; teachers cannot delete finalised records). Teachers limited to their sections.

#### C7.2 — Staff attendance
- **Spec:** §13, §10 · **Depends on:** C5.6
- **Build:** Daily employee attendance (same statuses), check-in/out times, self-view for employees.

#### C7.3 — Corrections & approval workflow
- **Spec:** §13 · **Depends on:** C7.1, C7.2
- **Build:** `AttendanceCorrection` (record, requested status, reason, requester, approver, decision, timestamps). Generic `Approval` pattern reusable by finance/leave/marks (put it in `common/approvals/` and document it).

#### C7.4 — Attendance reports & absence notifications
- **Spec:** §13, §21 · **Depends on:** C7.3, C1.7, C1.8
- **Build:** Daily report, monthly register (grid), attendance % per student/section, late-arrival report, staff reports; exports. On finalise, emit `student.absent` notifications to guardians (respecting preferences).

#### C7.5 — Device bridge: QR, RFID, biometric
- **Spec:** §13 ("backend integration service or local device bridge") · **Depends on:** C7.1, C7.2
- **Build:** `AttendanceDevice` (instituteId, type QR/RFID/BIOMETRIC, location, hashed API key, lastSeenAt). Device API (`POST /api/devices/attendance-events`, API-key auth, idempotency key, batch upload for offline devices). QR mode: scanning the ID card QR (C5.8) from a staff phone/kiosk page. RFID/biometric: documented contract for a **local bridge service** that reads hardware and posts events; ship a reference bridge stub (Node CLI) + mapping of card/fingerprint IDs to people. No browser-only biometric claims.
- **Done when:** simulated device events create attendance records; invalid keys rejected; docs explain bridge setup.

---

### Phase 8 — Homework and class diary

#### C8.1 — Homework, assignments, materials, submissions
- **Spec:** §15 · **Depends on:** C5.7, C1.3
- **Build:** `Assignment` (type HOMEWORK/ASSIGNMENT, section(s), subject, title, instructions, attachments, dueAt, maxMarks, allowLate), `LearningMaterial` (notes/PDFs), `Submission` (student, files, text, submittedAt, late flag, grade, feedback, status). Teacher: create, review queue, grade, feedback. Student/parent views come with C12.3/C12.4 but the API is built here. `homework.created` and deadline-reminder notifications.

#### C8.2 — Daily class diary
- **Spec:** §16 · **Depends on:** C5.7
- **Build:** `DiaryEntry` (date, section, subject, topic covered, homework, class performance, teacher remarks, publishedAt). Draft → publish; only published entries visible to parents/students. Head teacher review view.

---

### Phase 9 — Examinations

#### C9.1 — Exam setup, schedules, date sheets, rooms, invigilators
- **Spec:** §14 · **Depends on:** C6.1
- **Build:** `ExamType` (weekly, monthly, midterm, final, practical — configurable), `Exam` (session, type, name, classes, status DRAFT/SCHEDULED/ONGOING/MARKING/PUBLISHED), `ExamSubject` (exam, class, subject, date, start/end, max/pass marks, room), invigilator assignments with conflict checks against timetable/duties. Date sheet PDF. `exam.announced` notification.

#### C9.2 — Question bank & question papers
- **Spec:** §14 · **Depends on:** C9.1, C1.3
- **Build:** `Question` (subject, class, topic, type MCQ/SHORT/LONG, text, options, answer, marks, difficulty), paper builder (pick/random by blueprint), paper file upload, restricted access until exam date.

#### C9.3 — Marks entry, approval, grading schemes
- **Spec:** §14 · **Depends on:** C9.1
- **Build:** `GradingScheme` (ranges → grade, GPA points), `Mark` (examSubject, student, obtained, absent flag, remarks, enteredBy, status DRAFT/SUBMITTED/APPROVED). Teachers enter only for assigned section+subject; submit → approval (C7.3 pattern); approved marks locked (edits need re-open with audit).

#### C9.4 — Results publishing, merit lists, report cards
- **Spec:** §14, §17 · **Depends on:** C9.3, C4.6
- **Build:** `Result` computation (totals, %, grade, position) as a job; publish/unpublish with permission; merit lists per section/class; branded report cards (single/bulk PDF); `results.published` notification.

---

### Phase 10 — Fees and accounting

#### C10.1 — Fee heads, structures, discounts, scholarships, fines
- **Spec:** §18 · **Depends on:** C5.4
- **Build:** `FeeHead` (monthly, annual, admission, exam, transport, library, custom), `FeeStructure` (session, class, head, amount, frequency), student-level overrides, `Discount`/`Scholarship` (percent/fixed, per head, validity, approval), late-fine rules (fixed/daily, grace days). Money in minor units.

#### C10.2 — Fee vouchers
- **Spec:** §18 Voucher generation · **Depends on:** C10.1, C4.6, C1.5
- **Build:** `FeeVoucher` + `FeeVoucherLine` with every spec field (logo, school, student, admission no., class, section, month, breakdown, previous balance, discount, fine, total, due date, instructions). Bulk generation per month/class as a job (idempotent per student+period), branded PDF, cancel/regenerate with audit. `fee.due` notifications.

#### C10.3 — Fee payments, receipts, balances
- **Spec:** §18 · **Depends on:** C10.2
- **Build:** `FeePayment` (voucher, amount, method, reference, receivedAt, receivedBy), partial payments, receipts (PDF), student ledger & outstanding balances, collection screen for receptionist/accountant, `fee.paid` notification. Reversal (not delete) with approval.

#### C10.4 — Chart of accounts & double-entry ledger with approvals
- **Spec:** §18 Accounting, §24 (financial approval) · **Depends on:** C10.3
- **Build:** `Account` (code, name, type ASSET/LIABILITY/EQUITY/INCOME/EXPENSE, parent), default chart per institute; `JournalEntry` + `JournalLine` (debits = credits enforced in DB transaction), statuses DRAFT/PENDING_APPROVAL/POSTED/REVERSED, approval via `common/approvals`. Fee payments and (later) payroll post automatically. Posted entries immutable.

#### C10.5 — Income, expenses, cashbook, bank accounts
- **Spec:** §18 · **Depends on:** C10.4
- **Build:** Expense categories, expense entry with receipts (C1.3) and approval, other income, bank accounts & cash accounts, cashbook view, bank reconciliation (basic).

#### C10.6 — Financial statements & AR/AP
- **Spec:** §18 · **Depends on:** C10.5
- **Build:** General ledger, trial balance, profit & loss, balance sheet, cash flow (date range, comparison), accounts receivable (fees outstanding ageing), accounts payable (vendor bills). All exportable (C1.8). Tests: statements balance for seeded data.

---

### Phase 11 — HR, leave and payroll

#### C11.1 — Leave management
- **Spec:** §20, §17 (parent leave applications) · **Depends on:** C5.6
- **Build:** Leave types (paid/unpaid, yearly quota, carry-forward), balances per employee per year, applications → approval → attendance auto-marked LEAVE; student leave applications from parents (approved by class teacher). `leave.approved` notification.

#### C11.2 — Salary structures, allowances, deductions, advances, loans
- **Spec:** §19 · **Depends on:** C5.6
- **Build:** Salary components (basic, allowances, bonuses, deductions, overtime rates), per-employee structure with effective dates, advances & loans with instalment schedules.

#### C11.3 — Payroll runs, approval, salary slips, ledger posting
- **Spec:** §19 · **Depends on:** C11.2, C10.4, C4.6
- **Build:** Monthly payroll run (draft → review → approve → paid) using attendance/leave for unpaid days, overtime, loan instalments; branded salary slip PDFs; payment history; journal posting; employees see their own slips.

#### C11.4 — Employee performance records
- **Spec:** §10, §20 · **Depends on:** C5.6
- **Build:** Review cycles, criteria, ratings, comments, acknowledgement by employee.

---

### Phase 12 — Role portals and family features

#### C12.1 — Portal framework & role dashboards
- **Spec:** §1, §7, §16, §17 · **Depends on:** C0.6
- **Build:** After login, route to the dashboard for the user's primary role; role-specific nav sets; school-level announcements (extends C2.5). Dashboard widgets are components that read their own permission-scoped endpoints.

#### C12.2 — Teacher portal
- **Spec:** §16 · **Depends on:** C12.1, C6.2, C7.1, C8.1, C8.2, C9.3
- **Build:** Dashboard: today's classes/timetable, assigned students count, attendance summary, pending assignments to grade, upcoming exams, duties, notifications. Pages for every teacher permission in §16 (assigned classes/students, attendance, homework, notes, marks, results, diary, leave, salary slips, own attendance).

#### C12.3 — Parent accounts & parent portal
- **Spec:** §17 · **Depends on:** C12.1, C5.2, C7.4, C8.2, C9.4, C10.3
- **Build:** Parent user accounts linked to `Guardian` (invite via email/SMS). Child switcher for multiple children. Every query restricted to linked children (service-level + int-tests). Pages: diary, attendance history/%, homework/assignments, results/progress reports, fee vouchers/payment history, leave applications.

#### C12.4 — Student portal
- **Spec:** §1, §15 · **Depends on:** C12.1, C8.1, C9.4
- **Build:** Own timetable, homework with submission upload, feedback, deadlines, results, attendance, announcements.

#### C12.5 — Other role dashboards
- **Spec:** §1 · **Depends on:** C12.1
- **Build:** Principal (school-wide KPIs, approvals inbox), Head Teacher (academic oversight, diary/marks review), Accountant (collections, dues, approvals), Receptionist (admissions enquiries, visitor/fee collection quick actions).

#### C12.6 — Complaints & suggestions
- **Spec:** §17 · **Depends on:** C12.3, C1.7
- **Build:** `Complaint` (type COMPLAINT/SUGGESTION, category, description, attachments, student, raisedBy) with statuses Submitted → Received → Under Review → Assigned → In Progress → Resolved → Closed; `ComplaintEvent` history for every change (who, when, note); assignment to staff; `complaint.updated` notifications.

#### C12.7 — Teacher–parent communication & meetings
- **Spec:** §17 · **Depends on:** C12.2, C12.3
- **Build:** Message threads between a guardian and their child's teachers (moderation/audit, no cross-family visibility). Parent-teacher meeting slots, booking, reminders, notes.

---

### Phase 13 — Notification delivery

#### C13.1 — Email/SMS/push delivery + preference enforcement
- **Spec:** §21 · **Depends on:** C1.7, C1.4
- **Build:** Channel adapters: email (C1.4 MailService), SMS (provider interface + one provider, see §9 Q3), web push (VAPID, service worker). Delivery log with retries; per-institute channel enablement; quiet hours.

#### C13.2 — Wire all spec notification events
- **Spec:** §21 events · **Depends on:** C13.1 + source modules
- **Build/verify:** student absent (C7.4), fee due (C10.2), fee paid (C10.3), new homework & assignment deadline (C8.1), exam announced (C9.1), results published (C9.4), complaint updated (C12.6), leave approved (C11.1), new announcement (C2.5/C12.1). One int-test per event.

---

### Phase 14 — Reports and analytics

#### C14.1 — Report catalogue
- **Spec:** §22 · **Depends on:** C1.8 + source modules
- **Build:** Reports page listing every §22 report with filters and PDF/Excel/CSV/print: student, teacher, attendance, fee collection, outstanding fees, expenses, salaries, examinations, academic performance, admissions. Scheduled email delivery (optional).

#### C14.2 — School admin dashboard with live metrics
- **Spec:** §7 dashboard, §4 · **Depends on:** C7.4, C10.3, C9.1
- **Build:** Replace the sample figures on the school dashboard with real data: students, teachers, parents, employees, today's attendance, absentees, pending admissions, pending fees, monthly income/expenses, upcoming exams, recent activity; ECharts trends. Global search (students, employees, vouchers) in the top bar.

---

### Phase 15 — Hardening and release

#### C15.1 — End-to-end tests
- **Build:** Playwright suites for: register → approve → login; admit student → enroll → mark attendance → parent sees it; generate voucher → pay → receipt; exam → marks → publish → report card. Run in CI.

#### C15.2 — Security review & hardening
- **Spec:** §24 · **Build:** Dependency audit (fix advisories listed in IMPLEMENTATION_PLAN.md), helmet/security headers, CSRF review for cookie refresh, rate limits per route class, password policy, account lockout, secrets scan, PII access audit, data export/delete requests.

#### C15.3 — Accessibility & responsive QA
- **Spec:** §4 · **Build:** Keyboard navigation, focus states, contrast in both themes, screen-reader labels, every page at mobile/tablet/desktop.

#### C15.4 — Performance & load
- **Build:** Index review with `EXPLAIN` on heavy queries (attendance, ledger, reports), pagination limits, caching for dashboards, load test of attendance marking and voucher generation.

#### C15.5 — Operations
- **Spec:** §24 (backup strategy), §26 (installation docs) · **Build:** Supabase PITR/backups and a tested restore drill; monitoring/alerts (errors, queue backlog); environment matrix (dev/staging/prod Supabase projects); deployment runbook for API, worker and web (hosting choice: §9 Q1); full installation documentation.

---

## 7. Spec traceability (nothing silently skipped)

| Spec section | Covered by |
| --- | --- |
| §1 Overview, 9 portals | C0.3 (roles), C0.6, C12.1–C12.5, C2.4 (Universal Admin users) |
| §2 Stack | C0.5 (shadcn-vue, TanStack Table, VeeValidate, ECharts, FullCalendar), C1.5 (Redis/BullMQ/Socket.IO), C1.3 (S3), §3 decisions (Docker, Supabase) |
| §3 Architecture & tenancy | C0.1, C0.2, C0.4, C1.1, C1.2, §4.2 conventions |
| §4 Design | C0.5, C0.6, C15.3 |
| §5 Public website & registration | C3.1, C3.2 (existing registration/approval/trial already built) |
| §6 Universal Admin | Existing (institutes, plans, subscriptions, settings, audit) + C2.1–C2.7 |
| §7 School Admin | C4.1–C4.6, C14.2, C2.1 (limits) |
| §8 Users & permissions | C0.3, C0.6, C4.4, C4.5 |
| §9 Students | C5.1–C5.5, C5.8 |
| §10 Teachers & staff | C5.6–C5.8, C7.2, C11.x |
| §11 Academics | C0.1, C0.2, C4.2, C4.3, C5.4, C5.7 |
| §12 Timetable & roster | C6.1, C6.2 |
| §13 Attendance | C7.1–C7.5 |
| §14 Examinations | C9.1–C9.4 |
| §15 Homework | C8.1, C12.3, C12.4 |
| §16 Teacher portal & diary | C8.2, C12.2 |
| §17 Parent portal & complaints | C12.3, C12.6, C12.7, C11.1 (leave) |
| §18 Fees & accounting | C10.1–C10.6 |
| §19 Payroll | C11.2, C11.3 |
| §20 HR & leave | C5.6, C11.1, C11.4, C7.2 |
| §21 Notifications | C1.7, C13.1, C13.2 |
| §22 Reports | C1.8, C14.1 |
| §23 Database | All chunks; see §8 entity map |
| §24 Security | Existing auth + C1.1–C1.4, C10.4, C15.2, C15.5 |
| §25 Development rules | §1.2 Definition of done, §4 conventions |
| §26 Deliverables | Docker: **not delivered by owner decision** (§3); everything else across phases; C15.5 installation docs |

## 8. Entity map (Spec §23)

| Spec entity | Prisma model(s) | Chunk |
| --- | --- | --- |
| Users, Institutes, Roles, Permissions, UserRoles, Plans, Subscriptions, AuditLogs | `User`, `Institute`, `Role`, `Permission`, `RolePermission`, `UserRole`, `Membership`, `Plan`, `Subscription`, `AuditLog` | Exist |
| Campuses, AcademicSessions | `Campus`, `AcademicSession` | Exist (C0.1 adds soft delete) |
| Classes, Sections, Subjects | `SchoolClass`, `Section`, `Subject` | C0.1 (migration) |
| Students, Guardians | `Student`, `Guardian`, `StudentGuardian`, `StudentMedical`, `Enrollment` | C5.1, C5.2, C5.4 |
| Teachers, Employees | `Employee` (type TEACHING/NON_TEACHING), `Department`, `Designation` | C5.6 |
| Timetables | `PeriodTemplate`, `Room`, `TimetableEntry`, `Substitution`, `Duty` | C6.1, C6.2 |
| Attendance, AttendanceDevices | `AttendanceRecord`, `StaffAttendance`, `AttendanceCorrection`, `AttendanceDevice` | C7.1–C7.5 |
| Exams, ExamSubjects, Marks, Results | `ExamType`, `Exam`, `ExamSubject`, `Mark`, `GradingScheme`, `Result` | C9.1–C9.4 |
| Assignments, Submissions | `Assignment`, `LearningMaterial`, `Submission` | C8.1 |
| FeeStructures, FeeVouchers, FeePayments | `FeeHead`, `FeeStructure`, `Discount`, `FeeVoucher`, `FeeVoucherLine`, `FeePayment` | C10.1–C10.3 |
| Accounts, Transactions, Expenses | `Account`, `JournalEntry`, `JournalLine`, `Expense`, `BankAccount` | C10.4, C10.5 |
| Payrolls, SalarySlips | `SalaryComponent`, `SalaryStructure`, `PayrollRun`, `SalarySlip`, `Loan` | C11.2, C11.3 |
| Complaints | `Complaint`, `ComplaintEvent` | C12.6 |
| Notifications | `Notification`, `NotificationPreference`, `NotificationDelivery` | C1.7, C13.1 |
| Documents | `File`, `DocumentTemplate`, `GeneratedDocument` | C1.3, C1.6, C4.6 |

## 9. Open questions for the product owner

Agents: do not guess these. If a chunk depends on one, mark it `[!] blocked` and ask.

1. **Hosting & Docker for production.** Where will the API, worker and web run (Render, Fly.io, a VPS, Vercel for web)? The API and worker must run in the same region as the Supabase database (currently ap-southeast-2); each query from far away costs ~300 ms. Docker was removed for development; is a production container image wanted? (Affects C15.5.)
2. **Payment provider** for platform subscriptions (Stripe, PayPro/JazzCash/Easypaisa for Pakistan, other)? (C2.3)
3. **SMS provider** and target countries. (C13.1)
4. **Email provider** (SMTP from a domain, Resend, SES…). (C1.4)
5. **Languages**: which UI languages besides English (e.g. Urdu, with right-to-left support)? (C4.1, C15.3)
6. **Grading rules** and report-card formats used by target schools. (C9.3, C9.4)
7. **Tax/invoice requirements** for platform invoices. (C2.2)
