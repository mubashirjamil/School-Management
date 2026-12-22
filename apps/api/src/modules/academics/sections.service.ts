import { Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { AuditService, changedFields } from '../../common/audit/audit.service'
import { containsText, paginate, parseSort } from '../../common/pagination/paginate'
import type { PaginationQueryDto } from '../../common/pagination/pagination-query.dto'
import { currentInstituteId } from '../../common/request-context'
import { InstituteTransaction } from '../../database/institute-transaction'
import { PrismaService } from '../../database/prisma.service'
import type { CreateSectionDto, UpdateSectionDto } from './dto/section.dto'

const duplicate = 'A section with this code already exists in this class'

@Injectable()
export class SectionsService {
  constructor(private readonly prisma: PrismaService, private readonly write: InstituteTransaction, private readonly audit: AuditService) {}

  async list(classId: string, query: PaginationQueryDto) {
    const instituteId = currentInstituteId()
    await this.requireClass(this.prisma, classId, instituteId)
    const text = containsText(query.search)
    const where: Prisma.SectionWhereInput = { instituteId, classId, deletedAt: null, ...(text ? { OR: [{ name: text }, { code: text }] } : {}) }
    const orderBy = parseSort(query.sort, ['name', 'code', 'createdAt'], [{ name: 'asc' }])
    return paginate(query, () => this.prisma.section.count({ where }), (window) => this.prisma.section.findMany({ where, orderBy, ...window }))
  }

  create(classId: string, input: CreateSectionDto) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      await this.requireClass(tx, classId, instituteId)
      const section = await tx.section.create({ data: { instituteId, classId, name: input.name, code: input.code, capacity: input.capacity } })
      await this.audit.record({ action: 'academics.section.created', entityType: 'Section', entityId: section.id, metadata: { classId, name: section.name, code: section.code } }, tx)
      return section
    })
  }

  update(classId: string, id: string, input: UpdateSectionDto) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      await this.requireSection(tx, classId, id, instituteId)
      const section = await tx.section.update({ where: { id, instituteId }, data: { name: input.name, code: input.code, capacity: input.capacity } })
      await this.audit.record({ action: 'academics.section.updated', entityType: 'Section', entityId: id, metadata: { classId, fields: changedFields(input) } }, tx)
      return section
    })
  }

  remove(classId: string, id: string) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      await this.requireSection(tx, classId, id, instituteId)
      await tx.section.update({ where: { id, instituteId }, data: { deletedAt: new Date() } })
      await this.audit.record({ action: 'academics.section.deleted', entityType: 'Section', entityId: id, metadata: { classId } }, tx)
      return { success: true }
    })
  }

  private async requireClass(client: Pick<Prisma.TransactionClient, 'schoolClass'>, classId: string, instituteId: string) {
    if (!await client.schoolClass.findFirst({ where: { id: classId, instituteId, deletedAt: null }, select: { id: true } })) throw new NotFoundException('Class not found')
  }

  private async requireSection(tx: Prisma.TransactionClient, classId: string, id: string, instituteId: string) {
    if (!await tx.section.findFirst({ where: { id, classId, instituteId, deletedAt: null }, select: { id: true } })) throw new NotFoundException('Section not found')
  }
}
