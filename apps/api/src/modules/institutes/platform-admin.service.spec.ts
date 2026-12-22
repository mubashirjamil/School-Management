import { ConflictException, NotFoundException } from '@nestjs/common'
import { InstituteStatus, SubscriptionStatus } from '@prisma/client'
import type { PrismaService } from '../../database/prisma.service'
import type { AuditService } from '../../common/audit/audit.service'
import { PlatformAdminService } from './platform-admin.service'

describe('PlatformAdminService', () => {
  const audit = { record: jest.fn().mockResolvedValue(undefined) }
  beforeEach(() => audit.record.mockClear())

  function setup(status: InstituteStatus = InstituteStatus.ACTIVE) {
    const tx = {
      institute: { findFirst: jest.fn(), update: jest.fn() },
      refreshToken: { updateMany: jest.fn().mockResolvedValue({ count: 2 }) },
    }
    const prisma = {
      institute: tx.institute,
      refreshToken: tx.refreshToken,
      $transaction: jest.fn(async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx)),
    } as unknown as PrismaService
    tx.institute.findFirst.mockResolvedValue({ id: 'school-1', name: 'Northfield', status })
    tx.institute.update.mockResolvedValue({ id: 'school-1', name: 'Northfield', status: InstituteStatus.SUSPENDED })
    return { service: new PlatformAdminService(prisma, audit as unknown as AuditService), prisma, tx }
  }

  it('suspends an active institute, revokes its sessions, and audits the change', async () => {
    const { service, tx } = setup(InstituteStatus.ACTIVE)
    const result = await service.setInstituteStatus('school-1', InstituteStatus.SUSPENDED)
    expect(result.status).toBe(InstituteStatus.SUSPENDED)
    expect(tx.institute.update).toHaveBeenCalledWith({ where: { id: 'school-1' }, data: { status: InstituteStatus.SUSPENDED } })
    expect(tx.refreshToken.updateMany).toHaveBeenCalledWith({ where: { membership: { instituteId: 'school-1' }, revokedAt: null }, data: { revokedAt: expect.any(Date) } })
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'institute.suspended', instituteId: 'school-1' }), tx)
  })

  it('rejects invalid status transitions', async () => {
    const { service, prisma } = setup(InstituteStatus.PENDING)
    await expect(service.setInstituteStatus('school-1', InstituteStatus.SUSPENDED)).rejects.toBeInstanceOf(ConflictException)
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('returns not found when institute detail is missing', async () => {
    const { service, prisma } = setup()
    const db = prisma as unknown as { institute: { findFirst: jest.Mock } }
    db.institute.findFirst.mockResolvedValue(null)
    await expect(service.getInstitute('missing')).rejects.toBeInstanceOf(NotFoundException)
  })

  it('filters and paginates platform subscriptions', async () => {
    const subscriptions = {
      count: jest.fn().mockResolvedValue(1),
      findMany: jest.fn().mockResolvedValue([{ id: 'subscription-1' }]),
      groupBy: jest.fn().mockResolvedValue([{ status: SubscriptionStatus.TRIAL, _count: { _all: 1 } }]),
    }
    const prisma = { subscription: subscriptions } as unknown as PrismaService
    const service = new PlatformAdminService(prisma, audit as unknown as AuditService)
    const result = await service.listSubscriptions({ status: SubscriptionStatus.TRIAL, search: 'Northfield', page: 2, pageSize: 5 })
    expect(result).toMatchObject({ total: 1, page: 2, pageSize: 5, statusCounts: { TRIAL: 1, ACTIVE: 0 } })
    expect(subscriptions.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 5, take: 5, where: expect.objectContaining({ status: SubscriptionStatus.TRIAL }) }))
  })
})
