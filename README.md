# Universal School Management SaaS

A multi-tenant school management platform built as a modular monolith. This repository is being delivered in phases; see [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for scope and status.

## Current phase: platform administration

The foundation and identity slice provide a Vue 3 + TypeScript dashboard, NestJS REST API, PostgreSQL/Prisma tenant identity, institute registration, login, rotating refresh sessions, database-backed tenant and permission guards, registration approval, and audit events. Universal Admin can now search and filter the institute directory and approve or reject pending registrations. Other business modules and the dashboard's sample figures remain planned work.

## Requirements

- Node.js 20+
- npm 10+
- PostgreSQL (a Supabase project works) and Node.js 20+ / npm 10+

## Start locally

1. Copy `.env.example` to `.env`, set `DATABASE_URL` to a Supabase Session Pooler URL (port 5432) or another PostgreSQL URL, and set `JWT_ACCESS_SECRET` to a random value of at least 32 characters.
2. Set the three `BOOTSTRAP_ADMIN_*` values before seeding to create the first Universal Admin.
3. Run `npm install`, then `npm run db:generate`, `npm run db:migrate`, and `npm run db:seed`.
4. Run `npm run dev`.

The frontend is at http://localhost:5173 and the API at http://localhost:3000. API documentation is at `/api/docs`. Universal Admin institute management is available at `/platform/institutes`.

`npm install` creates `package-lock.json`; use `npm ci` for subsequent clean installs. The initial Prisma migration has been applied to the connected development Supabase project. The local Docker Compose setup remains available for PostgreSQL and Redis if desired. Dependency advisories are recorded in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) and require review before production use.

The first Universal Admin is created only when all `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD`, and `BOOTSTRAP_ADMIN_NAME` values are set for `npm run db:seed`. Leave these values unset after bootstrap. Registration approval is on by default; the bootstrap admin can approve or reject pending schools via the API.

Authentication routes: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `POST /api/auth/logout-all`, `GET /api/auth/me`, and `GET /api/auth/plans`. Platform approvals are `PATCH /api/platform/institutes/:instituteId/approve` and `/reject`. Access tokens are short-lived bearer JWTs; the rotating opaque refresh token is stored hashed in the database and sent in an HttpOnly, SameSite cookie.

## Workspace layout

- `apps/web`: Vue 3, Vite, TypeScript, Pinia, Vue Router, Tailwind CSS.
- `apps/api`: NestJS modular monolith, Prisma, PostgreSQL, Redis/BullMQ, Socket.IO, Swagger.
- `packages/shared`: shared TypeScript contracts.

## Security foundations

Institute-owned rows carry `instituteId`; API routes use authenticated tenant context and permission checks. Tenant IDs must be derived from verified credentials or membership, never trusted from request payloads. Before production, configure real secrets, TLS, backups, S3-compatible storage, email/SMS providers, and operational monitoring.
