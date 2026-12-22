import { ForbiddenException } from '@nestjs/common'
import type { ExecutionContext } from '@nestjs/common'
import type { Reflector } from '@nestjs/core'
import { PermissionsGuard } from './permissions.guard'
import type { PrismaService } from '../../../database/prisma.service'

describe('PermissionsGuard', () => {
  const teacher = { userId: 'teacher-1', email: 'teacher@example.test', fullName: 'Teacher', isPlatformAdmin: false, instituteId: 'school-1', membershipId: 'membership-1', roles: ['TEACHER'] }
  function makeGuard(permission: string, findUnique: jest.Mock, principal = teacher) {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue([permission]) } as unknown as Reflector
    const prisma = { membership: { findUnique } } as unknown as PrismaService
    const context = { switchToHttp: () => ({ getRequest: () => ({ user: principal }) }), getHandler: () => ({}), getClass: () => ({}) } as unknown as ExecutionContext
    return { guard: new PermissionsGuard(reflector, prisma), context }
  }

  it('checks permission grants from persisted roles', async () => {
    const findUnique = jest.fn().mockResolvedValue({ roleLinks: [{ role: { instituteId: 'school-1', permissions: [{ permission: { key: 'attendance.create' } }] } }] })
    const { guard, context } = makeGuard('attendance.create', findUnique)
    await expect(guard.canActivate(context)).resolves.toBe(true)
    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'membership-1' } }))
  })

  it('denies a teacher a permission they do not hold', async () => {
    const findUnique = jest.fn().mockResolvedValue({ roleLinks: [{ role: { instituteId: 'school-1', permissions: [{ permission: { key: 'attendance.create' } }] } }] })
    const { guard, context } = makeGuard('payments.create', findUnique)
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException)
  })

  it('does not inherit a role attached to another institute', async () => {
    const findUnique = jest.fn().mockResolvedValue({ roleLinks: [{ role: { instituteId: 'school-b', permissions: [{ permission: { key: 'attendance.create' } }] } }] })
    const { guard, context } = makeGuard('attendance.create', findUnique)
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException)
  })

  it('restricts platform permissions to a database-verified platform administrator', async () => {
    const findUnique = jest.fn()
    const admin = { ...teacher, isPlatformAdmin: true }
    const { guard, context } = makeGuard('platform.institutes.approve', findUnique, admin)
    await expect(guard.canActivate(context)).resolves.toBe(true)
    expect(findUnique).not.toHaveBeenCalled()
  })
})
