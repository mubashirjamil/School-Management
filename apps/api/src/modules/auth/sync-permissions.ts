import type { Prisma } from '@prisma/client'
import { permissionCatalog, renamedPermissions } from './permission-catalog'
import { roleTemplates, type SchoolRoleKey } from './role-templates'

type Grant = { roleId: string; permissionId: string }

/**
 * Brings the database in line with the catalog and the role templates. Safe to run repeatedly.
 *
 * - Adds missing permissions and updates descriptions.
 * - Gives every school the system roles it is missing, with their template permissions.
 * - Tops up School Admin to its full template.
 * - For the other existing roles it grants only keys that are new in this run, so a permission a
 *   school removed on purpose is not handed back.
 *
 * Run it in one transaction: otherwise a failure half-way would leave new keys that no longer look new.
 */
export async function syncPermissions(tx: Prisma.TransactionClient) {
  const stored = new Map((await tx.permission.findMany()).map((permission) => [permission.key, permission]))

  for (const { from, to } of renamedPermissions) {
    const old = stored.get(from)
    if (!old) continue
    const current = stored.get(to)
    if (current) {
      const holders = await tx.rolePermission.findMany({ where: { permissionId: old.id }, select: { roleId: true } })
      await tx.rolePermission.createMany({ data: holders.map(({ roleId }) => ({ roleId, permissionId: current.id })), skipDuplicates: true })
      await tx.permission.delete({ where: { id: old.id } })
    } else {
      stored.set(to, await tx.permission.update({ where: { id: old.id }, data: { key: to } }))
    }
    stored.delete(from)
  }

  const added = permissionCatalog.filter(({ key }) => !stored.has(key))
  if (added.length) await tx.permission.createMany({ data: added })
  for (const { key, description } of permissionCatalog) {
    const current = stored.get(key)
    if (current && current.description !== description) await tx.permission.update({ where: { key }, data: { description } })
  }
  const permissionIds = new Map((await tx.permission.findMany({ select: { id: true, key: true } })).map(({ id, key }) => [key, id]))

  const institutes = await tx.institute.findMany({ select: { id: true } })
  const systemRoles = { instituteId: { not: null }, isSystem: true }
  const existing = new Set((await tx.role.findMany({ where: { instituteId: { not: null } }, select: { instituteId: true, key: true } })).map(({ instituteId, key }) => `${instituteId}:${key}`))
  const missingRoles = institutes.flatMap(({ id }) => roleTemplates
    .filter(({ key }) => !existing.has(`${id}:${key}`))
    .map(({ key, name, description }) => ({ instituteId: id, key, name, description, isSystem: true })))
  if (missingRoles.length) await tx.role.createMany({ data: missingRoles, skipDuplicates: true })

  const isNewRole = new Set(missingRoles.map(({ instituteId, key }) => `${instituteId}:${key}`))
  const isNewKey = new Set<string>(added.map(({ key }) => key))
  const templates = new Map(roleTemplates.map((template) => [template.key, template]))
  const grants: Grant[] = (await tx.role.findMany({ where: systemRoles, select: { id: true, instituteId: true, key: true } })).flatMap((role) => {
    const template = templates.get(role.key as SchoolRoleKey)
    if (!template) return []
    const wantsAll = role.key === 'SCHOOL_ADMIN' || isNewRole.has(`${role.instituteId}:${role.key}`)
    return template.permissions.filter((key) => wantsAll || isNewKey.has(key)).map((key) => ({ roleId: role.id, permissionId: permissionIds.get(key)! }))
  })
  const { count: granted } = grants.length ? await tx.rolePermission.createMany({ data: grants, skipDuplicates: true }) : { count: 0 }
  return { permissionsAdded: added.length, rolesCreated: missingRoles.length, granted }
}
