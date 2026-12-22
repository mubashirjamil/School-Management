import { ConflictException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { JwtService } from '@nestjs/jwt'
import { Prisma } from '@prisma/client'
import type { PrismaService } from '../../database/prisma.service'
import { AuthService } from './auth.service'
import { permissionCatalog } from './permission-catalog'
import type { RegisterInstituteDto } from './dto/register-institute.dto'

describe('AuthService.registerInstitute', () => {
  const input = {
    instituteName: 'Northfield School', instituteType: 'School', instituteEmail: 'Office@Northfield.test',
    administratorName: 'Ada Admin', administratorEmail: 'Ada@Northfield.test', administratorPassword: 'a-strong-password', planName: 'Starter',
  } as RegisterInstituteDto

  function setup() {
    const ops = {
      userCreate: { op: 'user.create' }, instituteCreate: { op: 'institute.create' }, userRoleCreate: { op: 'userRole.create' }, auditCreate: { op: 'auditLog.create' },
    }
    const prisma = {
      plan: { findFirst: jest.fn().mockResolvedValue({ id: 'plan-1', name: 'Starter', trialDays: 14 }) },
      platformSettings: { findUnique: jest.fn().mockResolvedValue({ registrationRequiresApproval: true, defaultTrialDays: 14 }) },
      permission: { createMany: jest.fn().mockResolvedValue({ count: 0 }), findMany: jest.fn().mockResolvedValue([{ id: 'perm-1' }, { id: 'perm-2' }]) },
      user: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn().mockReturnValue(ops.userCreate) },
      institute: { create: jest.fn().mockReturnValue(ops.instituteCreate) },
      userRole: { create: jest.fn().mockReturnValue(ops.userRoleCreate) },
      auditLog: { create: jest.fn().mockReturnValue(ops.auditCreate) },
      $transaction: jest.fn().mockResolvedValue([{ id: 'u' }, { id: 'inst-1', name: 'Northfield School', slug: 'northfield-school-abc123', status: 'PENDING' }, {}, {}]),
    }
    const config = { get: (_key: string, fallback: number) => fallback } as unknown as ConfigService
    const service = new AuthService(prisma as unknown as PrismaService, {} as JwtService, config)
    return { service, prisma, ops }
  }

  it('writes everything in one batched transaction with consistent pre-generated ids', async () => {
    const { service, prisma, ops } = setup()

    const result = await service.registerInstitute(input, '127.0.0.1')

    expect(result).toEqual({ institute: { id: 'inst-1', name: 'Northfield School', slug: 'northfield-school-abc123', status: 'PENDING' }, trialDays: 14, approvalRequired: true })
    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(prisma.$transaction).toHaveBeenCalledWith([ops.userCreate, ops.instituteCreate, ops.userRoleCreate, ops.auditCreate])

    const userData = prisma.user.create.mock.calls[0][0].data
    const instituteData = prisma.institute.create.mock.calls[0][0].data
    const userRoleData = prisma.userRole.create.mock.calls[0][0].data
    expect(userData.email).toBe('ada@northfield.test')
    expect(userData.passwordHash).not.toBe(input.administratorPassword)
    expect(instituteData.status).toBe('PENDING')
    expect(instituteData.memberships.create).toEqual({ id: userRoleData.membershipId, userId: userData.id })
    expect(instituteData.roles.create.id).toBe(userRoleData.roleId)
    expect(instituteData.roles.create.permissions.createMany.data).toEqual([{ permissionId: 'perm-1' }, { permissionId: 'perm-2' }])
    expect(instituteData.subscriptions.create).toEqual(expect.objectContaining({ planId: 'plan-1', status: 'TRIAL', trialEndsAt: expect.any(Date) }))
    expect(prisma.auditLog.create.mock.calls[0][0].data).toEqual(expect.objectContaining({ instituteId: instituteData.id, actorId: userData.id, action: 'institute.registered' }))
  })

  it('inserts catalog permissions only when some are missing', async () => {
    const { service, prisma } = setup()
    const allSchoolKeys = permissionCatalog.filter(([key]) => !key.startsWith('platform.'))
    prisma.permission.findMany.mockResolvedValue(allSchoolKeys.map((_, index) => ({ id: `perm-${index}` })))
    await service.registerInstitute(input)
    expect(prisma.permission.createMany).not.toHaveBeenCalled()
    expect(prisma.permission.findMany).toHaveBeenCalledTimes(1)
  })

  it('rejects an email that is already registered without starting a transaction', async () => {
    const { service, prisma } = setup()
    prisma.user.findUnique.mockResolvedValue({ id: 'existing' })
    await expect(service.registerInstitute(input)).rejects.toBeInstanceOf(ConflictException)
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('maps a unique-constraint race to 409', async () => {
    const { service, prisma } = setup()
    prisma.$transaction.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('Unique constraint failed', { code: 'P2002', clientVersion: 'test' }))
    await expect(service.registerInstitute(input)).rejects.toBeInstanceOf(ConflictException)
  })
})
