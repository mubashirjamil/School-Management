import { BadRequestException } from '@nestjs/common'
import type { AuditService } from '../../common/audit/audit.service'
import { requestContext } from '../../common/request-context'
import type { PrismaService } from '../../database/prisma.service'
import { SchoolAdminService } from './school-admin.service'

describe('SchoolAdminService', () => {
  function setup() {
    const tx = { institute: { update: jest.fn().mockResolvedValue({ id: 'school-1' }) } }
    const prisma = { institute: { findUniqueOrThrow: jest.fn() }, $transaction: jest.fn((work: (client: typeof tx) => unknown) => work(tx)) }
    const audit = { record: jest.fn() }
    return { tx, audit, service: new SchoolAdminService(prisma as unknown as PrismaService, audit as unknown as AuditService) }
  }

  it('updates only the caller school and audits just the fields that were sent', async () => {
    const { service, tx, audit } = setup()
    await requestContext.run({ actorId: 'user-1', instituteId: 'school-1' }, () => service.updateSettings({ name: 'New name', phone: undefined }))
    expect(tx.institute.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'school-1' } }))
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'school.settings.updated', metadata: { fields: ['name'] } }), tx)
  })

  it('asks for a school workspace when the caller has none', async () => {
    const { service } = setup()
    expect(() => requestContext.run({ actorId: 'user-1' }, () => service.settings())).toThrow(BadRequestException)
  })
})
