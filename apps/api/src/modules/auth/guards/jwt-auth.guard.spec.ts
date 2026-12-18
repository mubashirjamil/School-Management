import { UnauthorizedException } from '@nestjs/common'
import type { ExecutionContext } from '@nestjs/common'
import type { Reflector } from '@nestjs/core'
import type { JwtService } from '@nestjs/jwt'
import { JwtAuthGuard } from './jwt-auth.guard'
import type { PrismaService } from '../../../database/prisma.service'

describe('JwtAuthGuard', () => {
  const claims = { sub: 'user-1', sid: 'session-family-1', instituteId: 'school-1', membershipId: 'membership-1', isPlatformAdmin: false, tokenType: 'access' as const }
  function makeGuard(sessionExists: boolean) {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(false) } as unknown as Reflector
    const jwt = { verifyAsync: jest.fn().mockResolvedValue(claims) } as unknown as JwtService
    const prisma = { user: { findUnique: jest.fn().mockResolvedValue({ id: 'user-1', email: 'user@example.test', fullName: 'User', status: 'ACTIVE', isPlatformAdmin: false }) }, refreshToken: { findFirst: jest.fn().mockResolvedValue(sessionExists ? { id: 'refresh-1' } : null) } } as unknown as PrismaService
    const request = { headers: { authorization: 'Bearer access-token' } }
    const context = { switchToHttp: () => ({ getRequest: () => request }), getHandler: () => ({}), getClass: () => ({}) } as unknown as ExecutionContext
    return { guard: new JwtAuthGuard(reflector, jwt, prisma), context, request }
  }

  it('authenticates an active user while the backing session family is live', async () => {
    const { guard, context, request } = makeGuard(true)
    await expect(guard.canActivate(context)).resolves.toBe(true)
    expect(request).toHaveProperty('user.userId', 'user-1')
  })

  it('immediately rejects access tokens after their session family is revoked', async () => {
    const { guard, context } = makeGuard(false)
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException)
  })
})
