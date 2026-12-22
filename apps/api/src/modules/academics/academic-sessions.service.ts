import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { AuditService, changedFields } from '../../common/audit/audit.service'
import { containsText, paginate, parseSort } from '../../common/pagination/paginate'
import type { PaginationQueryDto } from '../../common/pagination/pagination-query.dto'
import { currentInstituteId } from '../../common/request-context'
import { InstituteTransaction } from '../../database/institute-transaction'
import { PrismaService } from '../../database/prisma.service'
import type { CreateAcademicSessionDto, UpdateAcademicSessionDto } from './dto/academic-session.dto'

const duplicate = 'An academic session with this name already exists'

/** Rules: sessions never overlap, and a school with any sessions always has exactly one current session. */
@Injectable()
export class AcademicSessionsService {
  constructor(private readonly prisma: PrismaService, private readonly write: InstituteTransaction, private readonly audit: AuditService) {}

  list(query: PaginationQueryDto) {
    const name = containsText(query.search)
    const where: Prisma.AcademicSessionWhereInput = { instituteId: currentInstituteId(), deletedAt: null, ...(name ? { name } : {}) }
    const orderBy = parseSort(query.sort, ['name', 'startsAt', 'endsAt', 'createdAt'], [{ startsAt: 'desc' }])
    return paginate(query, () => this.prisma.academicSession.count({ where }), (window) => this.prisma.academicSession.findMany({ where, orderBy, ...window }))
  }

  async get(id: string) {
    const session = await this.prisma.academicSession.findFirst({ where: { id, instituteId: currentInstituteId(), deletedAt: null } })
    if (!session) throw new NotFoundException('Academic session not found')
    return session
  }

  create(input: CreateAcademicSessionDto) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      const startsAt = new Date(input.startsAt)
      const endsAt = new Date(input.endsAt)
      await this.assertDates(tx, instituteId, startsAt, endsAt)
      const isCurrent = !await tx.academicSession.findFirst({ where: { instituteId, deletedAt: null, isCurrent: true }, select: { id: true } })
      const session = await tx.academicSession.create({ data: { instituteId, name: input.name, startsAt, endsAt, isCurrent } })
      await this.audit.record({ action: 'academics.session.created', entityType: 'AcademicSession', entityId: session.id, metadata: { name: session.name, isCurrent } }, tx)
      return session
    })
  }

  update(id: string, input: UpdateAcademicSessionDto) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      const existing = await this.requireSession(tx, id, instituteId)
      const startsAt = input.startsAt ? new Date(input.startsAt) : existing.startsAt
      const endsAt = input.endsAt ? new Date(input.endsAt) : existing.endsAt
      if (input.startsAt || input.endsAt) await this.assertDates(tx, instituteId, startsAt, endsAt, id)
      const session = await tx.academicSession.update({ where: { id, instituteId }, data: { name: input.name, startsAt, endsAt } })
      await this.audit.record({ action: 'academics.session.updated', entityType: 'AcademicSession', entityId: id, metadata: { fields: changedFields(input) } }, tx)
      return session
    })
  }

  setCurrent(id: string) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      await this.requireSession(tx, id, instituteId)
      await tx.academicSession.updateMany({ where: { instituteId, isCurrent: true, id: { not: id } }, data: { isCurrent: false } })
      const session = await tx.academicSession.update({ where: { id, instituteId }, data: { isCurrent: true } })
      await this.audit.record({ action: 'academics.session.current_changed', entityType: 'AcademicSession', entityId: id }, tx)
      return session
    })
  }

  remove(id: string) {
    return this.write.run(duplicate, async (tx, instituteId) => {
      const session = await this.requireSession(tx, id, instituteId)
      const classes = await tx.schoolClass.count({ where: { academicSessionId: id, instituteId, deletedAt: null } })
      if (classes) throw new ConflictException(`This academic session still has ${classes} class(es) and cannot be deleted`)
      if (session.isCurrent && await tx.academicSession.count({ where: { instituteId, deletedAt: null, id: { not: id } } })) {
        throw new ConflictException('This is the current academic session. Make another session current before deleting it')
      }
      await tx.academicSession.update({ where: { id, instituteId }, data: { deletedAt: new Date(), isCurrent: false } })
      await this.audit.record({ action: 'academics.session.deleted', entityType: 'AcademicSession', entityId: id }, tx)
      return { success: true }
    })
  }

  private async requireSession(tx: Prisma.TransactionClient, id: string, instituteId: string) {
    const session = await tx.academicSession.findFirst({ where: { id, instituteId, deletedAt: null } })
    if (!session) throw new NotFoundException('Academic session not found')
    return session
  }

  private async assertDates(tx: Prisma.TransactionClient, instituteId: string, startsAt: Date, endsAt: Date, ignoreId?: string) {
    if (endsAt <= startsAt) throw new BadRequestException('Session end must be after its start')
    // Both dates are inclusive, so two sessions sharing a day overlap.
    const clash = await tx.academicSession.findFirst({
      where: { instituteId, deletedAt: null, startsAt: { lte: endsAt }, endsAt: { gte: startsAt }, ...(ignoreId ? { id: { not: ignoreId } } : {}) },
      select: { name: true },
    })
    if (clash) throw new ConflictException(`These dates overlap the academic session "${clash.name}"`)
  }
}
