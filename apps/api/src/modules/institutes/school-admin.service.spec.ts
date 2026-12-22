import { ConflictException, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import type { PrismaService } from '../../database/prisma.service'
import type { AuthPrincipal } from '../auth/auth.types'
import { SchoolAdminService } from './school-admin.service'

describe('SchoolAdminService.remove', () => {
  const user: AuthPrincipal = { userId: 'user-1', email: 'admin@school.test', fullName: 'School Admin', isPlatformAdmin: false, instituteId: 'school-1', roles: ['SCHOOL_ADMIN'] }

  function setup(deleteMany: jest.Mock) {
    const prisma = {
      academicSession: { deleteMany },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
    } as unknown as PrismaService
    return { service: new SchoolAdminService(prisma), prisma }
  }

  it('returns 409 when a restricted foreign key blocks the delete', async () => {
    const fkError = new Prisma.PrismaClientKnownRequestError('Foreign key constraint violated', { code: 'P2003', clientVersion: 'test' })
    const { service, prisma } = setup(jest.fn().mockRejectedValue(fkError))
    await expect(service.remove(user, 'academicSession', 'session-1')).rejects.toBeInstanceOf(ConflictException)
    expect(prisma.auditLog.create).not.toHaveBeenCalled()
  })

  it('scopes the delete to the caller institute and audits it', async () => {
    const deleteMany = jest.fn().mockResolvedValue({ count: 1 })
    const { service, prisma } = setup(deleteMany)
    await expect(service.remove(user, 'academicSession', 'session-1')).resolves.toEqual({ success: true })
    expect(deleteMany).toHaveBeenCalledWith({ where: { id: 'session-1', instituteId: 'school-1' } })
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1)
  })

  it('returns 404 when the record is not in the caller institute', async () => {
    const { service } = setup(jest.fn().mockResolvedValue({ count: 0 }))
    await expect(service.remove(user, 'academicSession', 'other-school-session')).rejects.toBeInstanceOf(NotFoundException)
  })

  it('rethrows unexpected database errors unchanged', async () => {
    const other = new Error('connection lost')
    const { service } = setup(jest.fn().mockRejectedValue(other))
    await expect(service.remove(user, 'academicSession', 'session-1')).rejects.toBe(other)
  })
})
