import { ForbiddenException } from '@nestjs/common'
import type { ExecutionContext } from '@nestjs/common'
import type { Reflector } from '@nestjs/core'
import { TenantMembershipGuard } from './tenant-membership.guard'
import type { PrismaService } from '../../../database/prisma.service'

describe('TenantMembershipGuard', () => {
  const principal = { userId: 'user-a', email: 'a@example.test', fullName: 'User A', isPlatformAdmin: false, instituteId: 'institute-a', membershipId: 'membership-a', roles: [] }

  function makeGuard(findFirst: jest.Mock, allowPending = false) {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(allowPending) } as unknown as Reflector
    const prisma = { membership: { findFirst } } as unknown as PrismaService
    const request = { user: { ...principal } }
    const context = { switchToHttp: () => ({ getRequest: () => request }), getHandler: () => ({}), getClass: () => ({}) } as unknown as ExecutionContext
    return { guard: new TenantMembershipGuard(reflector, prisma), context, request }
  }

  it('verifies the signed institute and membership pair against the database', async () => {
    const findFirst = jest.fn().mockResolvedValue({ institute: { id: 'institute-a', slug: 'northfield', status: 'ACTIVE', deletedAt: null }, roleLinks: [{ role: { key: 'TEACHER' } }] })
    const { guard, context, request } = makeGuard(findFirst)

    await expect(guard.canActivate(context)).resolves.toBe(true)
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'membership-a', userId: 'user-a', instituteId: 'institute-a' } }))
    expect(request.user.roles).toEqual(['TEACHER'])
  })

  it('rejects a membership that does not belong to the signed tenant', async () => {
    const findFirst = jest.fn().mockResolvedValue(null)
    const { guard, context } = makeGuard(findFirst)

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException)
  })
})
