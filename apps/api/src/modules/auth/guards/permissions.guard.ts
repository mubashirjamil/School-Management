import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { REQUIRED_PERMISSIONS_KEY } from '../../../common/auth-metadata'
import { PrismaService } from '../../../database/prisma.service'
import type { AuthPrincipal } from '../auth.types'

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(REQUIRED_PERMISSIONS_KEY, [context.getHandler(), context.getClass()]) ?? []
    if (!required.length) return true
    const principal = context.switchToHttp().getRequest<{ user: AuthPrincipal }>().user
    if (required.every((permission) => permission.startsWith('platform.')) && principal.isPlatformAdmin) return true
    if (!principal.membershipId) throw new ForbiddenException('An institute membership is required')
    const membership = await this.prisma.membership.findUnique({
      where: { id: principal.membershipId },
      include: { roleLinks: { include: { role: { select: { instituteId: true, permissions: { include: { permission: { select: { key: true } } } } } } } } },
    })
    const granted = new Set(membership?.roleLinks.flatMap(({ role }) => {
      if (role.instituteId !== null && role.instituteId !== principal.instituteId) return []
      return role.permissions.map(({ permission }) => permission.key)
    }) ?? [])
    const missing = required.filter((permission) => !granted.has(permission))
    if (missing.length) throw new ForbiddenException('You do not have permission to perform this action')
    return true
  }
}
