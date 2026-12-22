import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { AuditService, changedFields } from '../../common/audit/audit.service'
import { containsText, paginate, parseSort } from '../../common/pagination/paginate'
import { currentInstituteId } from '../../common/request-context'
import { InstituteTransaction } from '../../database/institute-transaction'
import { PrismaService } from '../../database/prisma.service'
import type { CreateClassDto, ListClassesDto, UpdateClassDto } from './dto/school-class.dto'

const duplicate = 'A class with this code already exists in this academic session'
const classInclude = {
  sections: { where: { deletedAt: null }, orderBy: { name: 'asc' } },
  academicSession: { select: { name: true } },
  campus: { select: { name: true } },
} satisfies Prisma.SchoolClassInclude

@Injectable()
export class ClassesService {
  constructor(private readonly prisma: PrismaService, private readonly write: InstituteTransaction, private readonly audit: AuditService) {}

  list(query: ListClassesDto) {
    const text = containsText(query.search)
    const where: Prisma.SchoolClassWhereInput = {
      instituteId: currentInstituteId(), deletedAt: null, academicSessionId: query.academicSessionId, campusId: query.campusId,
      ...(text ? { OR: [{ name: text }, { code: text }] } : {}),
    }
    const orderBy = parseSort(query.sort, ['name', 'code', 'sortOrder', 'createdAt'], [{ sortOrder: 'asc' }, { name: 'asc' }])
    return paginate(query, () => this.prisma.schoolClass.count({ where }), (window) => this.prisma.schoolClass.findMany({ where, orderBy, include: classInclude, ...window }))
  }

  async get(id: string) {
    const schoolClass = await this.prisma.schoolClass.findFirst({ where: { id, instituteId: currentInstituteId(), deletedAt: null }, include: classInclude })
    if (!schoolClass) throw new NotFoundException('Class not found')
    return schoolClass
  }

  create(input: CreateClassDto) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      const session = await tx.academicSession.findFirst({ where: { id: input.academicSessionId, instituteId, deletedAt: null }, select: { id: true } })
      if (!session) throw new BadRequestException('Choose an academic session belonging to this school')
      await this.assertCampus(tx, input.campusId, instituteId)
      const schoolClass = await tx.schoolClass.create({
        data: { instituteId, academicSessionId: input.academicSessionId, campusId: input.campusId, name: input.name, code: input.code, sortOrder: input.sortOrder, capacity: input.capacity },
        include: classInclude,
      })
      await this.audit.record({ action: 'academics.class.created', entityType: 'SchoolClass', entityId: schoolClass.id, metadata: { name: schoolClass.name, code: schoolClass.code } }, tx)
      return schoolClass
    })
  }

  update(id: string, input: UpdateClassDto) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      await this.requireClass(tx, id, instituteId)
      await this.assertCampus(tx, input.campusId, instituteId)
      const schoolClass = await tx.schoolClass.update({
        where: { id, instituteId },
        data: { campusId: input.campusId, name: input.name, code: input.code, sortOrder: input.sortOrder, capacity: input.capacity },
        include: classInclude,
      })
      await this.audit.record({ action: 'academics.class.updated', entityType: 'SchoolClass', entityId: id, metadata: { fields: changedFields(input) } }, tx)
      return schoolClass
    })
  }

  remove(id: string) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      await this.requireClass(tx, id, instituteId)
      const sections = await tx.section.count({ where: { classId: id, instituteId, deletedAt: null } })
      if (sections) throw new ConflictException(`This class still has ${sections} section(s). Delete them first`)
      await tx.schoolClass.update({ where: { id, instituteId }, data: { deletedAt: new Date() } })
      await this.audit.record({ action: 'academics.class.deleted', entityType: 'SchoolClass', entityId: id }, tx)
      return { success: true }
    })
  }

  private async requireClass(tx: Prisma.TransactionClient, id: string, instituteId: string) {
    if (!await tx.schoolClass.findFirst({ where: { id, instituteId, deletedAt: null }, select: { id: true } })) throw new NotFoundException('Class not found')
  }

  private async assertCampus(tx: Prisma.TransactionClient, campusId: string | null | undefined, instituteId: string) {
    if (campusId && !await tx.campus.findFirst({ where: { id: campusId, instituteId, deletedAt: null }, select: { id: true } })) {
      throw new BadRequestException('Choose a campus belonging to this school')
    }
  }
}
