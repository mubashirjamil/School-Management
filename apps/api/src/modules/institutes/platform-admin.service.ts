import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InstituteStatus, Prisma } from '@prisma/client'
import type { Request } from 'express'
import type { AuthPrincipal } from '../auth/auth.types'
import { PrismaService } from '../../database/prisma.service'
import type { UpdateInstituteDto } from './dto/update-institute.dto'
import type { CreatePlanDto } from './dto/create-plan.dto'
import type { UpdatePlanDto } from './dto/update-plan.dto'

@Injectable()
export class PlatformAdminService {
  constructor(private readonly prisma: PrismaService) {}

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
}
