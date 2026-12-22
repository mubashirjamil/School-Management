import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'
import { permissionCatalog } from '../src/modules/auth/permission-catalog'

const prisma = new PrismaClient()

/** Upserts every catalog permission so new keys and changed descriptions reach the database. */
async function syncPermissions() {
  for (const [key, description] of permissionCatalog) {
    await prisma.permission.upsert({ where: { key }, update: { description }, create: { key, description } })
  }
}

/**
 * Registration grants the School Admin role only the permissions that existed at sign-up time.
 * Give every existing School Admin system role any non-platform permission it is missing.
 */
async function backfillSchoolAdminRoles() {
  const schoolPermissions = await prisma.permission.findMany({ where: { NOT: { key: { startsWith: 'platform.' } } }, select: { id: true } })
  const roles = await prisma.role.findMany({ where: { key: 'SCHOOL_ADMIN', isSystem: true, instituteId: { not: null } }, select: { id: true } })
  for (const role of roles) {
    await prisma.rolePermission.createMany({ data: schoolPermissions.map(({ id }) => ({ roleId: role.id, permissionId: id })), skipDuplicates: true })
  }
  return roles.length
}

async function main() {
  await syncPermissions()
  const backfilled = await backfillSchoolAdminRoles()
  console.log(`Permissions synced: ${permissionCatalog.length}. School Admin roles checked: ${backfilled}.`)
  await prisma.platformSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, registrationRequiresApproval: true, defaultTrialDays: 14 } })
  await prisma.plan.upsert({ where: { name: 'Starter' }, update: {}, create: { name: 'Starter', monthlyPrice: 29, yearlyPrice: 290, trialDays: 14, studentLimit: 500, teacherLimit: 50, campusLimit: 1, storageLimitMb: 1024, features: ['students', 'attendance', 'academics'] } })
  const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase()
  const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD
  const adminName = process.env.BOOTSTRAP_ADMIN_NAME?.trim()
  if (adminEmail && adminPassword && adminName) {
    const existing = await prisma.user.findUnique({ where: { email: adminEmail } })
    if (existing) await prisma.user.update({ where: { id: existing.id }, data: { isPlatformAdmin: true, status: 'ACTIVE' } })
    else await prisma.user.create({ data: { email: adminEmail, fullName: adminName, passwordHash: await hash(adminPassword, 12), isPlatformAdmin: true } })
  }
}

main().finally(() => prisma.$disconnect())
