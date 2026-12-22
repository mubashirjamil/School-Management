import { Injectable } from '@nestjs/common'
import { AuditService, changedFields } from '../../common/audit/audit.service'
import { currentInstituteId } from '../../common/request-context'
import { PrismaService } from '../../database/prisma.service'
import type { UpdateSchoolSettingsDto } from './dto/update-school-settings.dto'

const settingsSelect = { id: true, name: true, email: true, phone: true, country: true, timezone: true, currency: true, logoUrl: true, slogan: true, address: true, city: true, instituteType: true } as const

@Injectable()
export class SchoolAdminService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  settings() {
    return this.prisma.institute.findUniqueOrThrow({ where: { id: currentInstituteId() }, select: settingsSelect })
  }

  updateSettings(input: UpdateSchoolSettingsDto) {
    const id = currentInstituteId()
    return this.prisma.$transaction(async (tx) => {
      const settings = await tx.institute.update({ where: { id }, data: { ...input }, select: settingsSelect })
      await this.audit.record({ action: 'school.settings.updated', entityType: 'Institute', entityId: id, metadata: { fields: changedFields(input) } }, tx)
      return settings
    })
  }
}
