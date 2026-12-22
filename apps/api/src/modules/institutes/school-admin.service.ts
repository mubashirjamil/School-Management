import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import type { AuthPrincipal } from '../auth/auth.types'
import { PrismaService } from '../../database/prisma.service'

const dependantLabels: Record<Kind, string> = { campus: 'campus', academicSession: 'academic session', schoolClass: 'class', subject: 'subject' }

type Kind = 'campus' | 'academicSession' | 'schoolClass' | 'subject'
@Injectable()
export class SchoolAdminService {
  constructor(private readonly prisma: PrismaService) {}
  private instituteId(user: AuthPrincipal) { if (!user.instituteId) throw new BadRequestException('Select a school workspace first'); return user.instituteId }
  async settings(user: AuthPrincipal) {
    const id = this.instituteId(user)
    return this.prisma.institute.findUniqueOrThrow({ where: { id }, select: { id: true, name: true, email: true, phone: true, country: true, timezone: true, currency: true, logoUrl: true, slogan: true, address: true, city: true, instituteType: true } })
  }
  async updateSettings(user: AuthPrincipal, body: Record<string, unknown>, ip?: string) {
    const id = this.instituteId(user)
    const allowed = ['name', 'email', 'phone', 'country', 'timezone', 'currency', 'logoUrl', 'slogan', 'address', 'city', 'instituteType']
    const data = Object.fromEntries(Object.entries(body).filter(([key]) => allowed.includes(key)))
    if (Object.values(data).some(value => value !== null && typeof value !== 'string')) throw new BadRequestException('School settings must be text values')
    const result = await this.prisma.institute.update({ where: { id }, data })
    await this.audit(user, id, 'school.settings.updated', 'Institute', id, ip, data)
    return result
  }
  async list(user: AuthPrincipal, kind: Kind) {
    const id = this.instituteId(user)
    if (kind === 'campus') return this.prisma.campus.findMany({ where: { instituteId: id }, orderBy: { name: 'asc' } })
    if (kind === 'academicSession') return this.prisma.academicSession.findMany({ where: { instituteId: id }, orderBy: { startsAt: 'desc' } })
    if (kind === 'schoolClass') return this.prisma.schoolClass.findMany({ where: { instituteId: id }, include: { sections: true, academicSession: { select: { name: true } }, campus: { select: { name: true } } }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] })
    return this.prisma.subject.findMany({ where: { instituteId: id }, orderBy: { name: 'asc' } })
  }
  async create(user: AuthPrincipal, kind: Kind, body: Record<string, unknown>, ip?: string) {
    const instituteId = this.instituteId(user)
    const name = this.text(body.name, 'name')
    const code = kind === 'academicSession' ? '' : this.text(body.code, 'code')
    let result: { id: string }
    if (kind === 'campus') result = await this.prisma.campus.create({ data: { instituteId, name, code, address: this.optionalText(body.address) } })
    else if (kind === 'academicSession') {
      const startsAt = new Date(this.text(body.startsAt, 'startsAt')); const endsAt = new Date(this.text(body.endsAt, 'endsAt'))
      if (Number.isNaN(startsAt.valueOf()) || Number.isNaN(endsAt.valueOf()) || endsAt <= startsAt) throw new BadRequestException('Session end must be after its start')
      result = await this.prisma.academicSession.create({ data: { instituteId, name, startsAt, endsAt, isCurrent: false } })
    } else if (kind === 'schoolClass') {
      const academicSessionId = this.text(body.academicSessionId, 'academicSessionId')
      const session = await this.prisma.academicSession.findFirst({ where: { id: academicSessionId, instituteId }, select: { id: true } })
      if (!session) throw new BadRequestException('Choose an academic session belonging to this school')
      const campusId = this.optionalText(body.campusId)
      if (campusId && !await this.prisma.campus.findFirst({ where: { id: campusId, instituteId } })) throw new BadRequestException('Choose a campus belonging to this school')
      result = await this.prisma.schoolClass.create({ data: { instituteId, academicSessionId, campusId, name, code, capacity: this.optionalNumber(body.capacity), sortOrder: Number(body.sortOrder ?? 0) } })
    } else result = await this.prisma.subject.create({ data: { instituteId, name, code, category: this.optionalText(body.category) ?? 'CORE' } })
    await this.audit(user, instituteId, `school.${kind}.created`, kind, result.id, ip, { name, code })
    return result
  }
  async remove(user: AuthPrincipal, kind: Kind, id: string, ip?: string) {
    try {
      return await this.removeRow(user, kind, id, ip)
    } catch (error) {
      // Foreign keys use ON DELETE RESTRICT, so records still in use cannot be removed.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException(`This ${dependantLabels[kind]} is still in use by other records and cannot be deleted`)
      }
      throw error
    }
  }
  private async removeRow(user: AuthPrincipal, kind: Kind, id: string, ip?: string) {
    const instituteId = this.instituteId(user)
    if (kind === 'campus') { const row = await this.prisma.campus.deleteMany({ where: { id, instituteId } }); if (!row.count) throw new NotFoundException('Campus not found') }
    if (kind === 'academicSession') { const row = await this.prisma.academicSession.deleteMany({ where: { id, instituteId } }); if (!row.count) throw new NotFoundException('Academic session not found') }
    if (kind === 'schoolClass') { const row = await this.prisma.schoolClass.deleteMany({ where: { id, instituteId } }); if (!row.count) throw new NotFoundException('Class not found') }
    if (kind === 'subject') { const row = await this.prisma.subject.deleteMany({ where: { id, instituteId } }); if (!row.count) throw new NotFoundException('Subject not found') }
    await this.audit(user, instituteId, `school.${kind}.deleted`, kind, id, ip, {})
    return { success: true }
  }
  async setCurrentSession(user: AuthPrincipal, id: string, ip?: string) {
    const instituteId = this.instituteId(user)
    const session = await this.prisma.academicSession.findFirst({ where: { id, instituteId }, select: { id: true } })
    if (!session) throw new NotFoundException('Academic session not found')
    await this.prisma.$transaction([this.prisma.academicSession.updateMany({ where: { instituteId }, data: { isCurrent: false } }), this.prisma.academicSession.update({ where: { id }, data: { isCurrent: true } })])
    await this.audit(user, instituteId, 'school.session.current_changed', 'AcademicSession', id, ip, {})
    return { success: true }
  }
  private text(value: unknown, field: string) { if (typeof value !== 'string' || !value.trim()) throw new BadRequestException(`${field} is required`); return value.trim() }
  private optionalText(value: unknown) { if (value == null || value === '') return null; if (typeof value !== 'string') throw new BadRequestException('Expected text value'); return value.trim() }
  private optionalNumber(value: unknown) { if (value == null || value === '') return null; const number = Number(value); if (!Number.isInteger(number) || number < 1) throw new BadRequestException('Capacity must be a positive whole number'); return number }
  private async audit(user: AuthPrincipal, instituteId: string, action: string, entityType: string, entityId: string, ipAddress: string | undefined, metadata: object) { await this.prisma.auditLog.create({ data: { instituteId, actorId: user.userId, action, entityType, entityId, ipAddress, metadata } }) }
}
