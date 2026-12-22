import type { PrismaService } from '../../database/prisma.service'
import type { AuthPrincipal } from './auth.types'
import { platformPermissionKeys } from './permission-catalog'

/** Permission keys the caller holds through the roles of their current membership. */
export async function membershipPermissions(prisma: PrismaService, principal: AuthPrincipal): Promise<string[]> {
  if (!principal.membershipId) return []
  const membership = await prisma.membership.findUnique({
    where: { id: principal.membershipId },
    include: { roleLinks: { include: { role: { select: { instituteId: true, permissions: { include: { permission: { select: { key: true } } } } } } } } },
  })
  const keys = membership?.roleLinks.flatMap(({ role }) => {
    // Never honour a role that belongs to another school.
    if (role.instituteId !== null && role.instituteId !== principal.instituteId) return []
    return role.permissions.map(({ permission }) => permission.key)
  }) ?? []
  return [...new Set(keys)]
}

/** Everything the caller may do, for the web app to decide what to show. */
export async function effectivePermissions(prisma: PrismaService, principal: AuthPrincipal): Promise<string[]> {
  const school = (await membershipPermissions(prisma, principal)).filter((key) => !key.startsWith('platform.'))
  return [...school, ...(principal.isPlatformAdmin ? platformPermissionKeys : [])].sort()
}
