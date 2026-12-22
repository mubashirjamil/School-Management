import type { PrismaService } from '../../database/prisma.service'
import { effectivePermissions } from './effective-permissions'
import { permissionCatalog, schoolPermissionKeys } from './permission-catalog'
import { roleTemplates, type SchoolRoleKey } from './role-templates'

const permissionsOf = (key: SchoolRoleKey) => roleTemplates.find((template) => template.key === key)!.permissions

describe('permission catalog', () => {
  it('has unique keys and keeps the ones the code already used', () => {
    const keys = permissionCatalog.map(({ key }) => key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toEqual(expect.arrayContaining(['dashboard.view', 'students.create', 'attendance.approve', 'fees.view', 'reports.export', 'users.manage', 'school.settings.manage', 'platform.plans.manage']))
  })
})

describe('role templates', () => {
  it('defines the 8 school roles, each with unique permissions', () => {
    expect(roleTemplates.map(({ key }) => key)).toEqual(['SCHOOL_ADMIN', 'PRINCIPAL', 'HEAD_TEACHER', 'TEACHER', 'ACCOUNTANT', 'RECEPTIONIST', 'PARENT', 'STUDENT'])
    for (const { permissions } of roleTemplates) expect(new Set(permissions).size).toBe(permissions.length)
  })

  it('lets a teacher record attendance but not delete finalised attendance', () => {
    expect(permissionsOf('TEACHER')).toEqual(expect.arrayContaining(['attendance.view', 'attendance.create', 'attendance.edit']))
    expect(permissionsOf('TEACHER')).not.toContain('attendance.delete')
  })

  it('lets an accountant issue vouchers but not touch marks', () => {
    expect(permissionsOf('ACCOUNTANT')).toEqual(expect.arrayContaining(['vouchers.create', 'vouchers.print']))
    expect(permissionsOf('ACCOUNTANT').filter((key) => key.startsWith('marks.'))).toEqual([])
  })

  it('gives parents and students view-only keys and no staff access to school records', () => {
    for (const role of ['PARENT', 'STUDENT'] as const) {
      expect(permissionsOf(role).every((key) => key.endsWith('.view'))).toBe(true)
      expect(permissionsOf(role).filter((key) => !key.startsWith('portal.'))).toEqual(['announcements.view', 'notifications.view'])
    }
    expect(permissionsOf('STUDENT')).not.toContain('portal.fees.view')
  })

  it('gives the school admin every staff permission and keeps settings, users and medical data limited', () => {
    expect(permissionsOf('SCHOOL_ADMIN')).toEqual(schoolPermissionKeys.filter((key) => !key.startsWith('portal.')))
    const holders = (key: (typeof schoolPermissionKeys)[number]) => roleTemplates.filter(({ permissions }) => permissions.includes(key)).map(({ key: role }) => role)
    expect(holders('roles.manage')).toEqual(['SCHOOL_ADMIN'])
    expect(holders('users.manage')).toEqual(['SCHOOL_ADMIN'])
    expect(holders('school.settings.manage')).toEqual(['SCHOOL_ADMIN'])
    expect(holders('students.medical.view')).toEqual(['SCHOOL_ADMIN', 'PRINCIPAL'])
  })
})

describe('effectivePermissions', () => {
  const user = { userId: 'u', email: 'u@example.test', fullName: 'U', isPlatformAdmin: false, instituteId: 'school-1', membershipId: 'm', roles: [] }
  const role = (instituteId: string, ...keys: string[]) => ({ role: { instituteId, permissions: keys.map((key) => ({ permission: { key } })) } })
  const prismaWith = (...roleLinks: unknown[]) => ({ membership: { findUnique: jest.fn().mockResolvedValue({ roleLinks }) } }) as unknown as PrismaService

  it('merges roles, drops duplicates and ignores roles of another school', async () => {
    const prisma = prismaWith(role('school-1', 'marks.view', 'dashboard.view'), role('school-1', 'dashboard.view'), role('school-2', 'users.manage'))
    await expect(effectivePermissions(prisma, user)).resolves.toEqual(['dashboard.view', 'marks.view'])
  })

  it('reports platform permissions only for a platform administrator', async () => {
    const prisma = prismaWith(role('school-1', 'dashboard.view', 'platform.plans.manage'))
    await expect(effectivePermissions(prisma, user)).resolves.toEqual(['dashboard.view'])
    const admin = await effectivePermissions(prismaWith(), { ...user, membershipId: undefined, instituteId: undefined, isPlatformAdmin: true })
    expect(admin).toContain('platform.plans.manage')
    expect(admin.every((key) => key.startsWith('platform.'))).toBe(true)
  })
})
