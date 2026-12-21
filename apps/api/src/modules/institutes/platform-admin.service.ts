import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InstituteStatus, Prisma, SubscriptionStatus } from '@prisma/client'
import type { Request } from 'express'
import type { AuthPrincipal } from '../auth/auth.types'
import { PrismaService } from '../../database/prisma.service'
import type { UpdateInstituteDto } from './dto/update-institute.dto'
import type { CreatePlanDto } from './dto/create-plan.dto'
import type { UpdatePlanDto } from './dto/update-plan.dto'
import type { UpdatePlatformSettingsDto } from './dto/update-platform-settings.dto'
import type { ListSubscriptionsDto } from './dto/list-subscriptions.dto'
import type { UpdateSubscriptionDto } from './dto/update-subscription.dto'

@Injectable()
export class PlatformAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview() {
    const [instituteGroups, subscriptionGroups, users, recentRegistrations, recentActivity] = await Promise.all([
      this.prisma.institute.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
      this.prisma.subscription.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.institute.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 6, select: { id: true, name: true, instituteType: true, status: true, createdAt: true } }),
      this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8, include: { actor: { select: { fullName: true } } } }),
    ])
    const instituteCounts = Object.fromEntries(Object.values(InstituteStatus).map((status) => [status, 0])) as Record<InstituteStatus, number>
    for (const item of instituteGroups) instituteCounts[item.status] = item._count._all
    const subscriptionCounts = Object.fromEntries(Object.values(SubscriptionStatus).map((status) => [status, 0])) as Record<SubscriptionStatus, number>
    for (const item of subscriptionGroups) subscriptionCounts[item.status] = item._count._all
    return { institutes: instituteCounts, subscriptions: subscriptionCounts, activeUsers: users, recentRegistrations, recentActivity }
  }

  getSettings() {
    return this.prisma.platformSettings.findUnique({ where: { id: 1 } })
  }

  async updateSettings(input: UpdatePlatformSettingsDto, actor: AuthPrincipal, ipAddress?: string) {
    return this.prisma.$transaction(async (tx) => {
      const settings = await tx.platformSettings.upsert({ where: { id: 1 }, create: { ...input }, update: { ...input } })
      await tx.auditLog.create({ data: { actorId: actor.userId, action: 'platform.settings.updated', entityType: 'PlatformSettings', entityId: '1', ipAddress, metadata: { fields: Object.keys(input) } } })
      return settings
    })
  }

  async listAuditLogs(input: { action?: string; entityType?: string; page: number; pageSize: number }) {
    const where: Prisma.AuditLogWhereInput = {
      ...(input.action ? { action: { contains: input.action, mode: 'insensitive' } } : {}),
      ...(input.entityType ? { entityType: { contains: input.entityType, mode: 'insensitive' } } : {}),
    }
    const [total, items] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (input.page - 1) * input.pageSize, take: input.pageSize, include: { actor: { select: { fullName: true, email: true } } } }),
    ])
    return { items, page: input.page, pageSize: input.pageSize, total }
  }

  async getInstitute(id: string) {
    const institute = await this.prisma.institute.findFirst({ where: { id, deletedAt: null }, include: {
      memberships: { orderBy: { createdAt: 'asc' }, select: { createdAt: true, user: { select: { id: true, fullName: true, email: true, status: true } }, roleLinks: { select: { role: { select: { key: true, name: true } } } } } },
      subscriptions: { orderBy: { createdAt: 'desc' }, include: { plan: { select: { id: true, name: true, monthlyPrice: true, yearlyPrice: true } } } },
      campuses: { select: { id: true, name: true, code: true } },
    } })
    if (!institute) throw new NotFoundException('Institute not found')
    return institute
  }

  async updateInstitute(id: string, input: UpdateInstituteDto, actor: AuthPrincipal, request: Request) {
    const current = await this.prisma.institute.findFirst({ where: { id, deletedAt: null }, select: { id: true } })
    if (!current) throw new NotFoundException('Institute not found')
    const data: Prisma.InstituteUpdateInput = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined))
    const institute = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.institute.update({ where: { id }, data })
      await tx.auditLog.create({ data: { instituteId: id, actorId: actor.userId, action: 'institute.updated', entityType: 'Institute', entityId: id, ipAddress: request.ip, metadata: { fields: Object.keys(data) } } })
      return updated
    })
    return institute
  }

  async setInstituteStatus(id: string, status: InstituteStatus, actor: AuthPrincipal, request: Request) {
    const existing = await this.prisma.institute.findFirst({ where: { id, deletedAt: null } })
    if (!existing) throw new NotFoundException('Institute not found')
    const allowed = (existing.status === InstituteStatus.ACTIVE && status === InstituteStatus.SUSPENDED)
      || (existing.status === InstituteStatus.SUSPENDED && status === InstituteStatus.ACTIVE)
    if (!allowed) throw new ConflictException(`Cannot change institute from ${existing.status} to ${status}`)
    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.institute.update({ where: { id }, data: { status } })
      if (status === InstituteStatus.SUSPENDED) {
        await tx.refreshToken.updateMany({ where: { membership: { instituteId: id }, revokedAt: null }, data: { revokedAt: new Date() } })
      }
      await tx.auditLog.create({ data: { instituteId: id, actorId: actor.userId, action: status === InstituteStatus.SUSPENDED ? 'institute.suspended' : 'institute.activated', entityType: 'Institute', entityId: id, ipAddress: request.ip, metadata: { previousStatus: existing.status, status } } })
      return row
    })
    return { id: updated.id, name: updated.name, status: updated.status }
  }

  listPlans() {
    return this.prisma.plan.findMany({ orderBy: [{ isActive: 'desc' }, { monthlyPrice: 'asc' }], include: { _count: { select: { subscriptions: true } } } })
  }

  async createPlan(input: CreatePlanDto, actor: AuthPrincipal, ipAddress?: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const plan = await tx.plan.create({ data: { name: input.name.trim(), monthlyPrice: input.monthlyPrice, yearlyPrice: input.yearlyPrice, trialDays: input.trialDays ?? 0, studentLimit: input.studentLimit ?? null, teacherLimit: input.teacherLimit ?? null, campusLimit: input.campusLimit ?? null, storageLimitMb: input.storageLimitMb ?? null, features: input.features ?? [], isActive: input.isActive ?? true } })
        await tx.auditLog.create({ data: { actorId: actor.userId, action: 'plan.created', entityType: 'Plan', entityId: plan.id, ipAddress, metadata: { name: plan.name } } })
        return plan
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A plan with this name already exists')
      throw error
    }
  }

  async updatePlan(id: string, input: UpdatePlanDto, actor: AuthPrincipal, ipAddress?: string) {
    const existing = await this.prisma.plan.findUnique({ where: { id }, select: { id: true } })
    if (!existing) throw new NotFoundException('Plan not found')
    try {
      return await this.prisma.$transaction(async (tx) => {
        const plan = await tx.plan.update({ where: { id }, data: { ...input, ...(input.name ? { name: input.name.trim() } : {}) } })
        await tx.auditLog.create({ data: { actorId: actor.userId, action: 'plan.updated', entityType: 'Plan', entityId: id, ipAddress, metadata: { fields: Object.keys(input) } } })
        return plan
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A plan with this name already exists')
      throw error
    }
  }

  async listSubscriptions(input: ListSubscriptionsDto) {
    const term = input.search?.trim()
    const where: Prisma.SubscriptionWhereInput = {
      ...(input.status ? { status: input.status } : {}),
      ...(term ? { institute: { OR: [{ name: { contains: term, mode: 'insensitive' } }, { slug: { contains: term, mode: 'insensitive' } }, { email: { contains: term, mode: 'insensitive' } }] } } : {}),
    }
    const [total, items, groups] = await Promise.all([
      this.prisma.subscription.count({ where }),
      this.prisma.subscription.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (input.page - 1) * input.pageSize, take: input.pageSize, include: { institute: { select: { id: true, name: true, slug: true, status: true } }, plan: { select: { id: true, name: true, monthlyPrice: true, yearlyPrice: true } } } }),
      this.prisma.subscription.groupBy({ by: ['status'], _count: { _all: true } }),
    ])
    const statusCounts = Object.fromEntries(Object.values(SubscriptionStatus).map((status) => [status, 0])) as Record<SubscriptionStatus, number>
    for (const group of groups) statusCounts[group.status] = group._count._all
    return { items, page: input.page, pageSize: input.pageSize, total, statusCounts }
  }

  async updateSubscription(id: string, input: UpdateSubscriptionDto, actor: AuthPrincipal, ipAddress?: string) {
    const existing = await this.prisma.subscription.findUnique({ where: { id }, select: { id: true, instituteId: true } })
    if (!existing) throw new NotFoundException('Subscription not found')
    const data: Prisma.SubscriptionUpdateInput = {
      ...(input.status ? { status: input.status } : {}),
      ...(input.planId ? { plan: { connect: { id: input.planId } } } : {}),
      ...(input.endsAt !== undefined ? { endsAt: input.endsAt ? new Date(input.endsAt) : null } : {}),
      ...(input.trialEndsAt !== undefined ? { trialEndsAt: input.trialEndsAt ? new Date(input.trialEndsAt) : null } : {}),
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const subscription = await tx.subscription.update({ where: { id }, data, include: { institute: { select: { id: true, name: true } }, plan: { select: { id: true, name: true } } } })
        await tx.auditLog.create({ data: { instituteId: existing.instituteId, actorId: actor.userId, action: 'subscription.updated', entityType: 'Subscription', entityId: id, ipAddress, metadata: { fields: Object.keys(input) } } })
        return subscription
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') throw new ConflictException('Selected plan does not exist')
      throw error
    }
  }
}
