import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { Request } from 'express'
import { ALLOW_PENDING_INSTITUTE_KEY, IS_PUBLIC_KEY } from '../../../common/auth-metadata'
import { PrismaService } from '../../../database/prisma.service'
import type { AuthPrincipal } from '../auth.types'

@Injectable()
export class TenantMembershipGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()])) return true
    const request = context.switchToHttp().getRequest<Request & { user: AuthPrincipal }>()
    const principal = request.user
    if (!principal.instituteId || !principal.membershipId) {
      if (principal.isPlatformAdmin) return true
      throw new ForbiddenException('An institute membership is required')
    }
    const membership = await this.prisma.membership.findFirst({
      where: { id: principal.membershipId, userId: principal.userId, instituteId: principal.instituteId },
      include: { institute: { select: { id: true, slug: true, status: true, deletedAt: true } }, roleLinks: { include: { role: { select: { key: true } } } } },
    })
    if (!membership || membership.institute.deletedAt) throw new ForbiddenException('Institute membership is no longer active')
    const allowPending = this.reflector.getAllAndOverride<boolean>(ALLOW_PENDING_INSTITUTE_KEY, [context.getHandler(), context.getClass()])
    if (membership.institute.status !== 'ACTIVE' && !(allowPending && membership.institute.status === 'PENDING')) {
      throw new ForbiddenException(`Institute is ${membership.institute.status.toLowerCase()}`)
    }
    principal.instituteStatus = membership.institute.status
    principal.instituteSlug = membership.institute.slug
    principal.roles = membership.roleLinks.map(({ role }) => role.key)
    return true
  }
}
