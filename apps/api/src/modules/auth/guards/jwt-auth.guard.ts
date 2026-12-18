import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'
import { IS_PUBLIC_KEY } from '../../../common/auth-metadata'
import { PrismaService } from '../../../database/prisma.service'
import type { AccessTokenClaims, AuthPrincipal } from '../auth.types'

type AuthenticatedRequest = Request & { user?: AuthPrincipal }

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly jwt: JwtService, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()])) return true
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>()
    const header = request.headers.authorization
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('A valid access token is required')

    try {
      const claims = await this.jwt.verifyAsync<AccessTokenClaims>(header.slice(7))
      if (claims.tokenType !== 'access' || !claims.sub || !claims.sid) throw new UnauthorizedException('Invalid access token')
      const user = await this.prisma.user.findUnique({ where: { id: claims.sub }, select: { id: true, email: true, fullName: true, status: true, isPlatformAdmin: true } })
      if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException('Account is not active')
      const activeSession = await this.prisma.refreshToken.findFirst({ where: { familyId: claims.sid, userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } }, select: { id: true } })
      if (!activeSession) throw new UnauthorizedException('Session has been revoked')
      request.user = {
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        isPlatformAdmin: user.isPlatformAdmin,
        ...(claims.instituteId ? { instituteId: claims.instituteId } : {}),
        ...(claims.membershipId ? { membershipId: claims.membershipId } : {}),
        roles: [],
      }
      return true
    } catch {
      throw new UnauthorizedException('Invalid or expired access token')
    }
  }
}
