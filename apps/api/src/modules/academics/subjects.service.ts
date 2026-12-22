import { Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { AuditService, changedFields } from '../../common/audit/audit.service'
import { containsText, paginate, parseSort } from '../../common/pagination/paginate'
import { currentInstituteId } from '../../common/request-context'
import { InstituteTransaction } from '../../database/institute-transaction'
import { PrismaService } from '../../database/prisma.service'
import type { CreateSubjectDto, ListSubjectsDto, UpdateSubjectDto } from './dto/subject.dto'

const duplicate = 'A subject with this code already exists'

@Injectable()
export class SubjectsService {
  constructor(private readonly prisma: PrismaService, private readonly write: InstituteTransaction, private readonly audit: AuditService) {}

  list(query: ListSubjectsDto) {
    const text = containsText(query.search)
    const where: Prisma.SubjectWhereInput = { instituteId: currentInstituteId(), deletedAt: null, category: query.category, ...(text ? { OR: [{ name: text }, { code: text }] } : {}) }
    const orderBy = parseSort(query.sort, ['name', 'code', 'category', 'createdAt'], [{ name: 'asc' }])
    return paginate(query, () => this.prisma.subject.count({ where }), (window) => this.prisma.subject.findMany({ where, orderBy, ...window }))
  }

  async get(id: string) {
    const subject = await this.prisma.subject.findFirst({ where: { id, instituteId: currentInstituteId(), deletedAt: null } })
    if (!subject) throw new NotFoundException('Subject not found')
    return subject
  }

  create(input: CreateSubjectDto) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      const subject = await tx.subject.create({ data: { instituteId, name: input.name, code: input.code, category: input.category } })
      await this.audit.record({ action: 'academics.subject.created', entityType: 'Subject', entityId: subject.id, metadata: { name: subject.name, code: subject.code } }, tx)
      return subject
    })
  }

  update(id: string, input: UpdateSubjectDto) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      await this.requireSubject(tx, id, instituteId)
      const subject = await tx.subject.update({ where: { id, instituteId }, data: { name: input.name, code: input.code, category: input.category } })
      await this.audit.record({ action: 'academics.subject.updated', entityType: 'Subject', entityId: id, metadata: { fields: changedFields(input) } }, tx)
      return subject
    })
  }

  remove(id: string) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      await this.requireSubject(tx, id, instituteId)
      await tx.subject.update({ where: { id, instituteId }, data: { deletedAt: new Date() } })
      await this.audit.record({ action: 'academics.subject.deleted', entityType: 'Subject', entityId: id }, tx)
      return { success: true }
    })
  }

  private async requireSubject(tx: Prisma.TransactionClient, id: string, instituteId: string) {
    if (!await tx.subject.findFirst({ where: { id, instituteId, deletedAt: null }, select: { id: true } })) throw new NotFoundException('Subject not found')
  }
}
