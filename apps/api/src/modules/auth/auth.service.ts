import { randomBytes, randomUUID, createHash } from 'node:crypto'
import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { InstituteStatus, Prisma, SubscriptionStatus } from '@prisma/client'
import { compare, hash } from 'bcryptjs'
import type { Request } from 'express'
import { PrismaService } from '../../database/prisma.service'
import { effectivePermissions } from './effective-permissions'
import { permissionCatalog, schoolPermissionKeys } from './permission-catalog'
import { roleTemplates } from './role-templates'
import type { AuthPrincipal, AccessTokenClaims } from './auth.types'
import type { RegisterInstituteDto } from './dto/register-institute.dto'
import type { LoginDto } from './dto/login.dto'

const schoolAdminRole = 'SCHOOL_ADMIN'
const refreshCookieName = 'school_refresh'
const safeUserSelect = { id: true, email: true, fullName: true, isPlatformAdmin: true } as const
const authMembershipInclude = { institute: true, roleLinks: { include: { role: { select: { key: true } } } } } as const

export type SessionTokens = { accessToken: string; refreshToken: string; user: AuthPrincipal }

@Injectable()
export class AuthService {
  private readonly refreshDays: number

  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService, config: ConfigService) {
    this.refreshDays = config.get<number>('JWT_REFRESH_DAYS', 30)
  }

  async registerInstitute(input: RegisterInstituteDto, ipAddress?: string) {
    if (Buffer.byteLength(input.administratorPassword, 'utf8') > 72) throw new ConflictException('Password is too long')
    const email = input.administratorEmail.trim().toLowerCase()
    const [plan, settings, existing, foundPermissions, passwordHash] = await Promise.all([
      this.prisma.plan.findFirst({ where: { name: input.planName, isActive: true } }),
      this.prisma.platformSettings.findUnique({ where: { id: 1 } }),
      this.prisma.user.findUnique({ where: { email }, select: { id: true } }),
      this.prisma.permission.findMany({ where: { key: { in: schoolPermissionKeys } }, select: { id: true, key: true } }),
      hash(input.administratorPassword, 12),
    ])
    if (!plan) throw new ConflictException('The selected subscription plan is unavailable')
    if (existing) throw new ConflictException('An account with this administrator email already exists')
    const trialDays = plan.trialDays || settings?.defaultTrialDays || 0
    const approvalRequired = settings?.registrationRequiresApproval ?? true
    const instituteStatus = approvalRequired ? InstituteStatus.PENDING : InstituteStatus.ACTIVE
    const slug = `${input.instituteName.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 55) || 'school'}-${randomBytes(3).toString('hex')}`

    // The seed keeps permissions in sync; only if the catalog gained keys since then, insert them
    // (idempotent) before the transaction so the new roles get their full sets.
    let permissions = foundPermissions
    if (permissions.length < schoolPermissionKeys.length) {
      await this.prisma.permission.createMany({ data: permissionCatalog, skipDuplicates: true })
      permissions = await this.prisma.permission.findMany({ where: { key: { in: schoolPermissionKeys } }, select: { id: true, key: true } })
    }

    // IDs are generated here so every write can go in one batched transaction: a few statements sent
    // together instead of ~10 sequential round trips, which timed out against a distant database region.
    const userId = randomUUID()
    const instituteId = randomUUID()
    const membershipId = randomUUID()
    const permissionIds = new Map(permissions.map(({ id, key }) => [key, id]))
    const roles = roleTemplates.map((template) => ({ ...template, id: randomUUID() }))
    const schoolAdmin = roles.find(({ key }) => key === schoolAdminRole)!

    try {
      const [, institute] = await this.prisma.$transaction([
        this.prisma.user.create({ data: { id: userId, email, fullName: input.administratorName.trim(), passwordHash }, select: { id: true } }),
        this.prisma.institute.create({
          data: {
            id: instituteId, name: input.instituteName.trim(), slug, instituteType: input.instituteType.trim(), email: input.instituteEmail.trim().toLowerCase(),
            slogan: input.slogan?.trim(), phone: input.phone?.trim(), address: input.address?.trim(), city: input.city?.trim(), country: input.country?.trim(), status: instituteStatus,
            memberships: { create: { id: membershipId, userId } },
            subscriptions: { create: {
              planId: plan.id,
              status: trialDays > 0 ? SubscriptionStatus.TRIAL : SubscriptionStatus.ACTIVE,
              startsAt: new Date(), trialEndsAt: trialDays > 0 ? new Date(Date.now() + trialDays * 86_400_000) : null,
            } },
          },
          select: { id: true, name: true, slug: true, status: true },
        }),
        this.prisma.role.createMany({ data: roles.map(({ id, key, name, description }) => ({ id, instituteId, key, name, description, isSystem: true })) }),
        this.prisma.rolePermission.createMany({
          data: roles.flatMap((role) => role.permissions.flatMap((key) => {
            const permissionId = permissionIds.get(key)
            return permissionId ? [{ roleId: role.id, permissionId }] : []
          })),
        }),
        this.prisma.userRole.create({ data: { membershipId, roleId: schoolAdmin.id } }),
        this.prisma.auditLog.create({ data: { instituteId, actorId: userId, action: 'institute.registered', entityType: 'Institute', entityId: instituteId, ipAddress, metadata: { approvalRequired, plan: plan.name } } }),
      ])
      return { institute, trialDays, approvalRequired }
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('An account or institute with these details already exists')
      throw error
    }
  }

  async login(input: LoginDto, request: Request): Promise<SessionTokens> {
    const email = input.email.trim().toLowerCase()
    const user = await this.prisma.user.findUnique({ where: { email }, include: { memberships: { include: authMembershipInclude } } })
    if (!user || user.status !== 'ACTIVE' || !(await compare(input.password, user.passwordHash))) throw new UnauthorizedException('Email or password is incorrect')
    const candidates = user.memberships.filter(({ institute }) => institute.deletedAt === null && institute.status !== 'SUSPENDED' && institute.status !== 'REJECTED')
    let membership = input.instituteSlug ? candidates.find(({ institute }) => institute.slug === input.instituteSlug) : candidates.length === 1 ? candidates[0] : undefined
    if (input.instituteSlug && !membership) throw new UnauthorizedException('No active membership exists for that institute')
    if (!membership && candidates.length > 1) throw new ConflictException({ message: 'Choose an institute to continue', institutes: candidates.map(({ institute }) => ({ name: institute.name, slug: institute.slug, status: institute.status })) })
    if (!membership && !user.isPlatformAdmin) throw new ForbiddenException('This account has no active institute membership')

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
    const principal: AuthPrincipal = {
      userId: user.id, email: user.email, fullName: user.fullName, isPlatformAdmin: user.isPlatformAdmin,
      ...(membership ? { instituteId: membership.instituteId, instituteSlug: membership.institute.slug, instituteStatus: membership.institute.status, membershipId: membership.id, roles: membership.roleLinks.map(({ role }) => role.key) } : { roles: [] }),
    }
    await this.writeAudit(this.prisma, { instituteId: membership?.instituteId, actorId: user.id, action: 'auth.login', entityType: 'User', entityId: user.id, ipAddress: request.ip })
    return this.createSession(principal, randomUUID())
  }

  async rotateRefreshToken(refreshToken: string, ipAddress?: string): Promise<SessionTokens> {
    const tokenHash = this.digest(refreshToken)
    const outcome = await this.prisma.$transaction(async (tx) => {
      const current = await tx.refreshToken.findUnique({ where: { tokenHash }, include: { user: true, membership: { include: authMembershipInclude } } })
      if (!current) return { kind: 'invalid' as const }
      if (current.revokedAt) {
        await tx.refreshToken.updateMany({ where: { familyId: current.familyId, revokedAt: null }, data: { revokedAt: new Date() } })
        await this.writeAudit(tx, { actorId: current.userId, instituteId: current.membership?.instituteId, action: 'auth.refresh_reuse_detected', entityType: 'RefreshToken', entityId: current.id, ipAddress })
        return { kind: 'reuse' as const }
      }
      if (current.expiresAt <= new Date() || current.user.status !== 'ACTIVE') {
        await tx.refreshToken.update({ where: { id: current.id }, data: { revokedAt: new Date() } })
        return { kind: 'invalid' as const }
      }
      if (current.membership && (current.membership.institute.deletedAt || ['SUSPENDED', 'REJECTED'].includes(current.membership.institute.status))) {
        await tx.refreshToken.updateMany({ where: { familyId: current.familyId, revokedAt: null }, data: { revokedAt: new Date() } })
        return { kind: 'invalid' as const }
      }
      const replacement = randomBytes(48).toString('base64url')
      const replacementId = randomUUID()
      const revoked = await tx.refreshToken.updateMany({ where: { id: current.id, revokedAt: null }, data: { revokedAt: new Date(), replacedBy: replacementId } })
      if (revoked.count !== 1) {
        await tx.refreshToken.updateMany({ where: { familyId: current.familyId, revokedAt: null }, data: { revokedAt: new Date() } })
        await this.writeAudit(tx, { actorId: current.userId, instituteId: current.membership?.instituteId, action: 'auth.refresh_reuse_detected', entityType: 'RefreshToken', entityId: current.id, ipAddress })
        return { kind: 'reuse' as const }
      }
      await tx.refreshToken.create({ data: { id: replacementId, userId: current.userId, membershipId: current.membershipId, tokenHash: this.digest(replacement), familyId: current.familyId, expiresAt: new Date(Date.now() + this.refreshDays * 86_400_000) } })
      const institute = current.membership?.institute
      const principal: AuthPrincipal = {
        userId: current.user.id, email: current.user.email, fullName: current.user.fullName, isPlatformAdmin: current.user.isPlatformAdmin,
        ...(current.membership ? { instituteId: current.membership.instituteId, instituteSlug: institute!.slug, instituteStatus: institute!.status, membershipId: current.membership.id, roles: current.membership.roleLinks.map(({ role }) => role.key) } : { roles: [] }),
      }
      await this.writeAudit(tx, { actorId: current.userId, instituteId: current.membership?.instituteId, action: 'auth.refresh_rotated', entityType: 'RefreshToken', entityId: replacementId, ipAddress })
      return { kind: 'ok' as const, refreshToken: replacement, principal, familyId: current.familyId }
    })
    if (outcome.kind === 'reuse') throw new UnauthorizedException('Refresh token reuse detected; sign in again')
    if (outcome.kind !== 'ok') throw new UnauthorizedException('Refresh token is invalid or expired')
    return { ...await this.signAccess(outcome.principal, outcome.familyId), refreshToken: outcome.refreshToken, user: outcome.principal }
  }

  async revokeRefreshFamily(refreshToken?: string, ipAddress?: string): Promise<void> {
    if (!refreshToken) return
    const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash: this.digest(refreshToken) } })
    if (!stored) return
    await this.prisma.refreshToken.updateMany({ where: { familyId: stored.familyId, revokedAt: null }, data: { revokedAt: new Date() } })
    await this.writeAudit(this.prisma, { actorId: stored.userId, action: 'auth.logout', entityType: 'RefreshToken', entityId: stored.id, ipAddress })
  }

  async revokeAllSessions(userId: string, ipAddress?: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } })
      await this.writeAudit(tx, { actorId: userId, action: 'auth.all_sessions_revoked', entityType: 'User', entityId: userId, ipAddress })
    })
  }

  async profile(user: AuthPrincipal) {
    return { user, permissions: await effectivePermissions(this.prisma, user) }
  }

  async getPlans() {
    return this.prisma.plan.findMany({ where: { isActive: true }, orderBy: { monthlyPrice: 'asc' }, select: { id: true, name: true, monthlyPrice: true, yearlyPrice: true, trialDays: true, studentLimit: true, teacherLimit: true, campusLimit: true, storageLimitMb: true, features: true } })
  }

  async listInstitutes(input: { status?: InstituteStatus; search?: string; page: number; pageSize: number }) {
    const term = input.search?.trim()
    const where: Prisma.InstituteWhereInput = {
      deletedAt: null,
      ...(input.status ? { status: input.status } : {}),
      ...(term ? { OR: [{ name: { contains: term, mode: 'insensitive' } }, { email: { contains: term, mode: 'insensitive' } }, { slug: { contains: term, mode: 'insensitive' } }] } : {}),
    }
    const [total, items, counts] = await Promise.all([
      this.prisma.institute.count({ where }),
      this.prisma.institute.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { name: 'asc' }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: {
          id: true, name: true, slug: true, instituteType: true, email: true, city: true, country: true, status: true, createdAt: true,
          memberships: { take: 1, orderBy: { createdAt: 'asc' }, select: { user: { select: { fullName: true, email: true } } } },
          subscriptions: { take: 1, orderBy: { createdAt: 'desc' }, select: { status: true, trialEndsAt: true, plan: { select: { name: true } } } },
        },
      }),
      this.prisma.institute.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
    ])
    const statusCounts = Object.fromEntries(Object.values(InstituteStatus).map((status) => [status, 0])) as Record<InstituteStatus, number>
    for (const row of counts) statusCounts[row.status] = row._count._all
    return { items: items.map(({ memberships, subscriptions, ...institute }) => ({ ...institute, administrator: memberships[0]?.user ?? null, subscription: subscriptions[0] ?? null })), page: input.page, pageSize: input.pageSize, total, statusCounts }
  }

  async approveInstitute(instituteId: string, actor: AuthPrincipal, request: Request) {
    const institute = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.institute.findUnique({ where: { id: instituteId } })
      if (!existing || existing.status !== InstituteStatus.PENDING) throw new ConflictException('Only pending institute registrations can be approved')
      const updated = await tx.institute.update({ where: { id: instituteId }, data: { status: InstituteStatus.ACTIVE } })
      await this.writeAudit(tx, { instituteId, actorId: actor.userId, action: 'institute.approved', entityType: 'Institute', entityId: instituteId, ipAddress: request.ip })
      return updated
    })
    return { id: institute.id, name: institute.name, slug: institute.slug, status: institute.status }
  }

  async rejectInstitute(instituteId: string, actor: AuthPrincipal, request: Request) {
    const institute = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.institute.findUnique({ where: { id: instituteId } })
      if (!existing || existing.status !== InstituteStatus.PENDING) throw new ConflictException('Only pending institute registrations can be rejected')
      const updated = await tx.institute.update({ where: { id: instituteId }, data: { status: InstituteStatus.REJECTED } })
      await this.writeAudit(tx, { instituteId, actorId: actor.userId, action: 'institute.rejected', entityType: 'Institute', entityId: instituteId, ipAddress: request.ip })
      return updated
    })
    return { id: institute.id, name: institute.name, slug: institute.slug, status: institute.status }
  }

  refreshCookieOptions() {
    return { httpOnly: true, secure: this.configIsProduction(), sameSite: 'strict' as const, path: '/api/auth', maxAge: this.refreshDays * 86_400_000 }
  }

  readonly cookieName = refreshCookieName

  private configIsProduction() { return process.env.NODE_ENV === 'production' }

  private async createSession(principal: AuthPrincipal, familyId: string): Promise<SessionTokens> {
    const refreshToken = randomBytes(48).toString('base64url')
    const expiresAt = new Date(Date.now() + this.refreshDays * 86_400_000)
    await this.prisma.refreshToken.create({ data: { userId: principal.userId, membershipId: principal.membershipId, tokenHash: this.digest(refreshToken), familyId, expiresAt } })
    await this.writeAudit(this.prisma, { actorId: principal.userId, instituteId: principal.instituteId, action: 'auth.session_created', entityType: 'RefreshToken', entityId: familyId })
    return { ...await this.signAccess(principal, familyId), refreshToken, user: principal }
  }

  private async signAccess(principal: AuthPrincipal, familyId: string) {
    const claims: AccessTokenClaims = { sub: principal.userId, sid: familyId, ...(principal.instituteId ? { instituteId: principal.instituteId, membershipId: principal.membershipId } : {}), isPlatformAdmin: principal.isPlatformAdmin, tokenType: 'access' }
    return { accessToken: await this.jwt.signAsync(claims) }
  }

  private digest(token: string) { return createHash('sha256').update(token).digest('hex') }

  private async writeAudit(client: PrismaService | Prisma.TransactionClient, fields: { instituteId?: string; actorId?: string; action: string; entityType: string; entityId?: string; ipAddress?: string; metadata?: Prisma.InputJsonObject }) {
    await client.auditLog.create({ data: { instituteId: fields.instituteId, actorId: fields.actorId, action: fields.action, entityType: fields.entityType, entityId: fields.entityId, ipAddress: fields.ipAddress, metadata: fields.metadata ?? {} } })
  }
}
