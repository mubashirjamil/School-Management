# Universal School Management SaaS

A multi-tenant school management platform built as a modular monolith. Work is delivered in phases: [PLAN.md](PLAN.md) is the chunked build plan for agents and developers (what to build next and how), [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) is the full product brief, and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) records what has been built.

## Current phase: platform administration

The foundation and identity slice provide Vue 3 + TypeScript, a NestJS REST API, PostgreSQL/Prisma tenant identity, institute registration, login, rotating refresh sessions, database-backed tenant and permission guards, registration approval, and audit events. Universal Admin can search/filter institutes, view and edit institute details, approve/reject registrations, suspend/reactivate schools, manage plan definitions and subscriptions, and view platform metrics, settings, and audit history. Other business modules and the school dashboard's sample figures remain planned work.

## Requirements

- Node.js 20+
- npm 10+
- A [Supabase](https://supabase.com) project (hosted PostgreSQL). No Docker is needed.

## Start locally

1. Copy `.env.example` to `.env` and set `JWT_ACCESS_SECRET` to a random value of at least 32 characters. Set the three `BOOTSTRAP_ADMIN_*` values before seeding to create the first Universal Admin.
2. In the Supabase dashboard, open **Connect**, copy the **Session pooler** connection string, and put it in `DATABASE_URL`, keeping the `?schema=...` suffix.
3. Run `npm install`, then `npm run db:generate`, `npm run db:deploy`, and `npm run db:seed`.
4. Run `npm run dev`.

The frontend is at http://localhost:5173 and the API at http://localhost:3000. API documentation is at `/api/docs`. Universal Admin overview, institutes, plans, platform settings, and audit history are available from the sidebar.

`npm install` creates `package-lock.json`; use `npm ci` for subsequent clean installs. The initial Prisma migration has been applied to the connected development Supabase project. Use `npm run db:migrate` to create a migration after schema changes, and `npm run db:deploy` to apply committed migrations. Dependency advisories are recorded in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) and require review before production use.

The first Universal Admin is created only when all `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD`, and `BOOTSTRAP_ADMIN_NAME` values are set for `npm run db:seed`. Leave these values unset after bootstrap. Registration approval is on by default.

Authentication routes: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `POST /api/auth/logout-all`, `GET /api/auth/me`, and `GET /api/auth/plans`. Platform routes include institute search/details/edit/approve/reject/status actions and plan list/create/edit at `/api/platform/institutes` and `/api/platform/plans`. Access tokens are short-lived bearer JWTs; the rotating opaque refresh token is stored hashed in the database and sent in an HttpOnly, SameSite cookie.

## Workspace layout

- `apps/web`: Vue 3, Vite, TypeScript, Pinia, Vue Router, Tailwind CSS.
- `apps/api`: NestJS modular monolith, Prisma, PostgreSQL (Supabase), Socket.IO, Swagger.
- `packages/shared`: shared TypeScript contracts.

## Security foundations

Institute-owned rows carry `instituteId`; API routes use authenticated tenant context and permission checks. Tenant IDs must be derived from verified credentials or membership, never trusted from request payloads. Before production, configure real secrets, TLS, backups, S3-compatible storage, email/SMS providers, and operational monitoring.
