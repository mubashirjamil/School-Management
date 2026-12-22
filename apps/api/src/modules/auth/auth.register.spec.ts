import { ConflictException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { JwtService } from '@nestjs/jwt'
import { Prisma } from '@prisma/client'
import type { PrismaService } from '../../database/prisma.service'
import { AuthService } from './auth.service'
import { schoolPermissionKeys } from './permission-catalog'
import { roleTemplates } from './role-templates'
import type { RegisterInstituteDto } from './dto/register-institute.dto'

describe('AuthService.registerInstitute', () => {
  const input = {
    instituteName: 'Northfield School', instituteType: 'School', instituteEmail: 'Office@Northfield.test',
    administratorName: 'Ada Admin', administratorEmail: 'Ada@Northfield.test', administratorPassword: 'a-strong-password', planName: 'Starter',
  } as RegisterInstituteDto

  function setup() {
    const ops = {
      userCreate: { op: 'user.create' }, instituteCreate: { op: 'institute.create' }, rolesCreate: { op: 'role.createMany' }, grantsCreate: { op: 'rolePermission.createMany' }, userRoleCreate: { op: 'userRole.create' }, auditCreate: { op: 'auditLog.create' },
    }
    const prisma = {
      plan: { findFirst: jest.fn().mockResolvedValue({ id: 'plan-1', name: 'Starter', trialDays: 14 }) },
      platformSettings: { findUnique: jest.fn().mockResolvedValue({ registrationRequiresApproval: true, defaultTrialDays: 14 }) },
      permission: { createMany: jest.fn().mockResolvedValue({ count: 0 }), findMany: jest.fn().mockResolvedValue(schoolPermissionKeys.map((key) => ({ id: `id:${key}`, key }))) },
      user: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn().mockReturnValue(ops.userCreate) },
      institute: { create: jest.fn().mockReturnValue(ops.instituteCreate) },
      role: { createMany: jest.fn().mockReturnValue(ops.rolesCreate) },
      rolePermission: { createMany: jest.fn().mockReturnValue(ops.grantsCreate) },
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
    expect(prisma.$transaction).toHaveBeenCalledWith([ops.userCreate, ops.instituteCreate, ops.rolesCreate, ops.grantsCreate, ops.userRoleCreate, ops.auditCreate])

    const userData = prisma.user.create.mock.calls[0][0].data
    const instituteData = prisma.institute.create.mock.calls[0][0].data
    const userRoleData = prisma.userRole.create.mock.calls[0][0].data
    expect(userData.email).toBe('ada@northfield.test')
    expect(userData.passwordHash).not.toBe(input.administratorPassword)
    expect(instituteData.status).toBe('PENDING')
    expect(instituteData.memberships.create).toEqual({ id: userRoleData.membershipId, userId: userData.id })
    const roles: Array<{ id: string; key: string; instituteId: string; isSystem: boolean }> = prisma.role.createMany.mock.calls[0][0].data
    expect(roles.map(({ key }) => key)).toEqual(roleTemplates.map(({ key }) => key))
    expect(roles.every((role) => role.instituteId === instituteData.id && role.isSystem)).toBe(true)
    expect(roles.find(({ key }) => key === 'SCHOOL_ADMIN')!.id).toBe(userRoleData.roleId)
    const grants: Array<{ roleId: string; permissionId: string }> = prisma.rolePermission.createMany.mock.calls[0][0].data
    for (const template of roleTemplates) {
      const roleId = roles.find(({ key }) => key === template.key)!.id
      expect(grants.filter((grant) => grant.roleId === roleId).map((grant) => grant.permissionId)).toEqual(template.permissions.map((key) => `id:${key}`))
    }
    expect(instituteData.subscriptions.create).toEqual(expect.objectContaining({ planId: 'plan-1', status: 'TRIAL', trialEndsAt: expect.any(Date) }))
    expect(prisma.auditLog.create.mock.calls[0][0].data).toEqual(expect.objectContaining({ instituteId: instituteData.id, actorId: userData.id, action: 'institute.registered' }))
  })

  it('inserts catalog permissions only when some are missing', async () => {
    const complete = setup()
    await complete.service.registerInstitute(input)
    expect(complete.prisma.permission.createMany).not.toHaveBeenCalled()

    const outdated = setup()
    outdated.prisma.permission.findMany.mockResolvedValueOnce([{ id: 'only', key: 'dashboard.view' }])
    await outdated.service.registerInstitute(input)
    expect(outdated.prisma.permission.createMany).toHaveBeenCalledTimes(1)
    expect(outdated.prisma.permission.findMany).toHaveBeenCalledTimes(2)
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
