import type { Prisma } from '@prisma/client'
import { permissionCatalog } from './permission-catalog'
import { roleTemplates } from './role-templates'
import { syncPermissions } from './sync-permissions'

type Row = { id: string; key: string; description: string }
type RoleRow = { id: string; instituteId: string; key: string; isSystem: boolean }

/** Tiny in-memory stand-in for the four tables the sync touches. */
function database(permissions: Row[], roles: RoleRow[], grants: Array<[string, string]>, institutes = ['s1']) {
  const held = new Set(grants.map((pair) => pair.join('|')))
  const tx = {
    permission: {
      findMany: async () => permissions.map((row) => ({ ...row })),
      update: async ({ where, data }: { where: Partial<Row>; data: Partial<Row> }) => Object.assign(permissions.find((row) => row.id === where.id || row.key === where.key)!, data),
      delete: async ({ where }: { where: { id: string } }) => { permissions.splice(permissions.findIndex((row) => row.id === where.id), 1); for (const pair of held) if (pair.endsWith(`|${where.id}`)) held.delete(pair) },
      createMany: async ({ data }: { data: Omit<Row, 'id'>[] }) => { permissions.push(...data.map((row) => ({ ...row, id: `p:${row.key}` }))) },
    },
    institute: { findMany: async () => institutes.map((id) => ({ id })) },
    role: {
      findMany: async ({ where }: { where: { isSystem?: boolean } }) => roles.filter((role) => where.isSystem === undefined || role.isSystem === where.isSystem),
      createMany: async ({ data }: { data: Omit<RoleRow, 'id'>[] }) => { roles.push(...data.map((role) => ({ ...role, id: `${role.instituteId}:${role.key}` }))) },
    },
    rolePermission: {
      findMany: async ({ where }: { where: { permissionId: string } }) => [...held].filter((pair) => pair.endsWith(`|${where.permissionId}`)).map((pair) => ({ roleId: pair.split('|')[0] })),
      createMany: async ({ data }: { data: Array<{ roleId: string; permissionId: string }> }) => {
        const before = held.size
        for (const { roleId, permissionId } of data) { if (!permissionId) throw new Error('unknown permission'); held.add(`${roleId}|${permissionId}`) }
        return { count: held.size - before }
      },
    },
  }
  const keysOf = (roleId: string) => [...held].filter((pair) => pair.startsWith(`${roleId}|`)).map((pair) => permissions.find((row) => row.id === pair.split('|')[1])!.key).sort()
  return { tx: tx as unknown as Prisma.TransactionClient, permissions, roles, keysOf }
}
const template = (key: string) => [...roleTemplates.find((role) => role.key === key)!.permissions].sort()

describe('syncPermissions', () => {
  it('creates all 8 roles with their template permissions, and does nothing the second time', async () => {
    const db = database([], [], [])
    await expect(syncPermissions(db.tx)).resolves.toEqual(expect.objectContaining({ permissionsAdded: permissionCatalog.length, rolesCreated: 8 }))
    for (const { key } of roleTemplates) expect(db.keysOf(`s1:${key}`)).toEqual(template(key))
    await expect(syncPermissions(db.tx)).resolves.toEqual({ permissionsAdded: 0, rolesCreated: 0, granted: 0 })
  })

  it('renames old keys without losing who held them, whether or not the new key exists yet', async () => {
    const old = { id: 'old', key: 'attendance.mark', description: 'x' }
    const custom = { id: 'custom', instituteId: 's1', key: 'MONITOR', isSystem: false }
    const renamed = database([{ ...old }], [{ ...custom }], [['custom', 'old']])
    await syncPermissions(renamed.tx)
    expect(renamed.keysOf('custom')).toEqual(['attendance.create'])

    const merged = database([{ ...old }, { id: 'new', key: 'attendance.create', description: 'y' }], [{ ...custom }], [['custom', 'old']])
    await syncPermissions(merged.tx)
    expect(merged.keysOf('custom')).toEqual(['attendance.create'])
    expect(merged.permissions.some(({ key }) => key === 'attendance.mark')).toBe(false)
  })

  it('does not hand back a permission a school removed, but does grant brand-new keys', async () => {
    const known = permissionCatalog.filter(({ key }) => key !== 'diary.create').map((row) => ({ ...row, id: `p:${row.key}` }))
    const db = database(known, [{ id: 't', instituteId: 's1', key: 'TEACHER', isSystem: true }], [['t', 'p:marks.view']])
    await syncPermissions(db.tx)
    expect(db.keysOf('t')).toEqual(['diary.create', 'marks.view'])
  })
})
