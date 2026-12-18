import { UnauthorizedException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { JwtService } from '@nestjs/jwt'
import { AuthService } from './auth.service'
import type { PrismaService } from '../../database/prisma.service'

describe('AuthService refresh rotation', () => {
  const rawToken = 'opaque-refresh-token-that-has-high-entropy'
  const principal = { userId: 'user-1', email: 'admin@school.test', fullName: 'School Admin', isPlatformAdmin: false, roles: [], instituteId: 'institute-1', instituteSlug: 'northfield', instituteStatus: 'ACTIVE' as const, membershipId: 'membership-1' }

  function makeService(transaction: jest.Mock, signAsync = jest.fn().mockResolvedValue('signed-access-token')) {
    const prisma = { $transaction: transaction } as unknown as PrismaService
    const jwt = { signAsync } as unknown as JwtService
    const config = { get: (_key: string, fallback: number) => fallback } as unknown as ConfigService
    return new AuthService(prisma, jwt, config)
  }

  it('revokes the remaining family and rejects a reused refresh token', async () => {
    const tx = {
      refreshToken: {
        findUnique: jest.fn().mockResolvedValue({ id: 'old-token', userId: 'user-1', membershipId: null, familyId: 'family-1', expiresAt: new Date(Date.now() + 60_000), revokedAt: new Date(), user: { status: 'ACTIVE' }, membership: null }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
    }
    const transaction = jest.fn((callback: (client: typeof tx) => unknown) => callback(tx))
    const service = makeService(transaction)

    await expect(service.rotateRefreshToken(rawToken)).rejects.toBeInstanceOf(UnauthorizedException)
    expect(tx.refreshToken.updateMany).toHaveBeenCalledWith({ where: { familyId: 'family-1', revokedAt: null }, data: { revokedAt: expect.any(Date) } })
    expect(tx.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: 'auth.refresh_reuse_detected' }) }))
  })

  it('revokes the old token, stores only a hash, and returns the rotated session', async () => {
    const tx = {
      refreshToken: {
        findUnique: jest.fn().mockResolvedValue({ id: 'old-token', userId: 'user-1', membershipId: 'membership-1', familyId: 'family-1', expiresAt: new Date(Date.now() + 60_000), revokedAt: null, user: { id: 'user-1', email: principal.email, fullName: principal.fullName, isPlatformAdmin: false, status: 'ACTIVE' }, membership: { id: 'membership-1', instituteId: 'institute-1', institute: { id: 'institute-1', slug: 'northfield', status: 'ACTIVE', deletedAt: null }, roleLinks: [{ role: { key: 'SCHOOL_ADMIN' } }] } }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockResolvedValue({}),
      },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
    }
    const transaction = jest.fn((callback: (client: typeof tx) => unknown) => callback(tx))
    const service = makeService(transaction)

    const session = await service.rotateRefreshToken(rawToken)

    expect(session.accessToken).toBe('signed-access-token')
    expect(session.refreshToken).not.toBe(rawToken)
    expect(session.user.roles).toEqual(['SCHOOL_ADMIN'])
    expect(tx.refreshToken.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'old-token', revokedAt: null }, data: expect.objectContaining({ replacedBy: expect.any(String) }) }))
    expect(tx.refreshToken.create).toHaveBeenCalledWith({ data: expect.objectContaining({ userId: 'user-1', membershipId: 'membership-1', familyId: 'family-1', tokenHash: expect.not.stringMatching(session.refreshToken) }) })
  })
})
