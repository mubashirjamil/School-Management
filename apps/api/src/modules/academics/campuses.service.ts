import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { AuditService, changedFields } from '../../common/audit/audit.service'
import { containsText, paginate, parseSort } from '../../common/pagination/paginate'
import type { PaginationQueryDto } from '../../common/pagination/pagination-query.dto'
import { currentInstituteId } from '../../common/request-context'
import { InstituteTransaction } from '../../database/institute-transaction'
import { PrismaService } from '../../database/prisma.service'
import type { CreateCampusDto, UpdateCampusDto } from './dto/campus.dto'

const duplicate = 'A campus with this code already exists'

@Injectable()
export class CampusesService {
  constructor(private readonly prisma: PrismaService, private readonly write: InstituteTransaction, private readonly audit: AuditService) {}

  list(query: PaginationQueryDto) {
    const text = containsText(query.search)
    const where: Prisma.CampusWhereInput = { instituteId: currentInstituteId(), deletedAt: null, ...(text ? { OR: [{ name: text }, { code: text }] } : {}) }
    const orderBy = parseSort(query.sort, ['name', 'code', 'createdAt'], [{ name: 'asc' }])
    return paginate(query, () => this.prisma.campus.count({ where }), (window) => this.prisma.campus.findMany({ where, orderBy, ...window }))
  }

  async get(id: string) {
    const campus = await this.prisma.campus.findFirst({ where: { id, instituteId: currentInstituteId(), deletedAt: null } })
    if (!campus) throw new NotFoundException('Campus not found')
    return campus
  }

  create(input: CreateCampusDto) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      const campus = await tx.campus.create({ data: { instituteId, name: input.name, code: input.code, address: input.address } })
      await this.audit.record({ action: 'academics.campus.created', entityType: 'Campus', entityId: campus.id, metadata: { name: campus.name, code: campus.code } }, tx)
      return campus
    })
  }

  update(id: string, input: UpdateCampusDto) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      await this.requireCampus(tx, id, instituteId)
      const campus = await tx.campus.update({ where: { id, instituteId }, data: { name: input.name, code: input.code, address: input.address } })
      await this.audit.record({ action: 'academics.campus.updated', entityType: 'Campus', entityId: id, metadata: { fields: changedFields(input) } }, tx)
      return campus
    })
  }

  remove(id: string) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      await this.requireCampus(tx, id, instituteId)
      const classes = await tx.schoolClass.count({ where: { campusId: id, instituteId, deletedAt: null } })
      if (classes) throw new ConflictException(`This campus still has ${classes} class(es). Move or delete them first`)
      await tx.campus.update({ where: { id, instituteId }, data: { deletedAt: new Date() } })
      await this.audit.record({ action: 'academics.campus.deleted', entityType: 'Campus', entityId: id }, tx)
      return { success: true }
    })
  }

  private async requireCampus(tx: Prisma.TransactionClient, id: string, instituteId: string) {
    if (!await tx.campus.findFirst({ where: { id, instituteId, deletedAt: null }, select: { id: true } })) throw new NotFoundException('Campus not found')
  }
}
