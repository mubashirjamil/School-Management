import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'
import { permissionCatalog } from '../src/modules/auth/permission-catalog'

const prisma = new PrismaClient()

async function main() {
  await prisma.permission.createMany({ data: permissionCatalog.map(([key, description]) => ({ key, description })), skipDuplicates: true })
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
