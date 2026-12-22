import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common'
import type { AuditService } from '../../common/audit/audit.service'
import { requestContext } from '../../common/request-context'
import { InstituteTransaction } from '../../database/institute-transaction'
import type { PrismaService } from '../../database/prisma.service'
import { AcademicSessionsService } from './academic-sessions.service'
import { CampusesService } from './campuses.service'
import { ClassesService } from './classes.service'
import { SectionsService } from './sections.service'

const inSchool = <T>(fn: () => T) => requestContext.run({ actorId: 'user-1', instituteId: 'school-1' }, fn)

function setup() {
  const model = () => ({
    findFirst: jest.fn().mockResolvedValue(null), count: jest.fn().mockResolvedValue(0), updateMany: jest.fn(),
    create: jest.fn(async ({ data }: { data: object }) => ({ id: 'new', ...data })), update: jest.fn(async ({ data }: { data: object }) => ({ id: 'row', ...data })),
  })
  const tx = { $queryRaw: jest.fn(), campus: model(), academicSession: model(), schoolClass: model(), section: model() }
  const prisma = { ...tx, $transaction: (work: (client: typeof tx) => unknown) => work(tx) } as unknown as PrismaService
  const audit = { record: jest.fn() }
  const deps = [prisma, new InstituteTransaction(prisma), audit as unknown as AuditService] as const
  return { tx, audit, sessions: new AcademicSessionsService(...deps), campuses: new CampusesService(...deps), classes: new ClassesService(...deps), sections: new SectionsService(...deps) }
}

describe('Academic session rules', () => {
  const input = { name: '2026-27', startsAt: '2026-04-01', endsAt: '2027-03-31' }

  it('makes the first session current, and later ones not', async () => {
    const { sessions, tx } = setup()
    await expect(inSchool(() => sessions.create(input))).resolves.toMatchObject({ isCurrent: true, instituteId: 'school-1' })
    tx.academicSession.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'current' })
    await expect(inSchool(() => sessions.create(input))).resolves.toMatchObject({ isCurrent: false })
  })

  it('rejects an end date that is not after the start', async () => {
    const { sessions, tx } = setup()
    await expect(inSchool(() => sessions.create({ ...input, endsAt: input.startsAt }))).rejects.toBeInstanceOf(BadRequestException)
    expect(tx.academicSession.create).not.toHaveBeenCalled()
  })

  it('rejects overlapping dates, looking only at live sessions of this school', async () => {
    const { sessions, tx } = setup()
    tx.academicSession.findFirst.mockResolvedValueOnce({ name: '2025-26' })
    await expect(inSchool(() => sessions.create(input))).rejects.toThrow('overlap the academic session "2025-26"')
    expect(tx.academicSession.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { instituteId: 'school-1', deletedAt: null, startsAt: { lte: new Date(input.endsAt) }, endsAt: { gte: new Date(input.startsAt) } },
    }))
  })

  it('checks an edited date against the stored one, ignoring the session itself', async () => {
    const { sessions, tx } = setup()
    tx.academicSession.findFirst.mockResolvedValueOnce({ id: 's1', startsAt: new Date('2026-04-01'), endsAt: new Date('2027-03-31') })
    await inSchool(() => sessions.update('s1', { endsAt: '2027-04-30' }))
    expect(tx.academicSession.findFirst).toHaveBeenLastCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: { not: 's1' }, startsAt: { lte: new Date('2027-04-30') } }) }))
  })

  it('switches the current session inside one school', async () => {
    const { sessions, tx } = setup()
    tx.academicSession.findFirst.mockResolvedValue({ id: 's2' })
    await inSchool(() => sessions.setCurrent('s2'))
    expect(tx.academicSession.updateMany).toHaveBeenCalledWith({ where: { instituteId: 'school-1', isCurrent: true, id: { not: 's2' } }, data: { isCurrent: false } })
    expect(tx.academicSession.update).toHaveBeenCalledWith({ where: { id: 's2', instituteId: 'school-1' }, data: { isCurrent: true } })
  })

  it('refuses to delete a session with classes, or the current one while others exist', async () => {
    const { sessions, tx } = setup()
    tx.academicSession.findFirst.mockResolvedValue({ id: 's1', isCurrent: true })
    tx.schoolClass.count.mockResolvedValueOnce(2)
    await expect(inSchool(() => sessions.remove('s1'))).rejects.toBeInstanceOf(ConflictException)
    tx.academicSession.count.mockResolvedValueOnce(1)
    await expect(inSchool(() => sessions.remove('s1'))).rejects.toThrow('Make another session current')
    expect(tx.academicSession.update).not.toHaveBeenCalled()
  })
})

describe('Campus, class and section rules', () => {
  it('soft-deletes and audits, and refuses while records depend on the row', async () => {
    const { campuses, classes, tx, audit } = setup()
    tx.campus.findFirst.mockResolvedValue({ id: 'c1' })
    tx.schoolClass.findFirst.mockResolvedValue({ id: 'k1' })
    tx.schoolClass.count.mockResolvedValueOnce(1)
    await expect(inSchool(() => campuses.remove('c1'))).rejects.toBeInstanceOf(ConflictException)
    tx.section.count.mockResolvedValueOnce(1)
    await expect(inSchool(() => classes.remove('k1'))).rejects.toBeInstanceOf(ConflictException)
    expect(audit.record).not.toHaveBeenCalled()

    await inSchool(() => classes.remove('k1'))
    expect(tx.schoolClass.update).toHaveBeenCalledWith({ where: { id: 'k1', instituteId: 'school-1' }, data: { deletedAt: expect.any(Date) } })
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'academics.class.deleted' }), tx)
  })

  it('rejects a session or campus that is not in this school', async () => {
    const { classes, tx } = setup()
    const input = { academicSessionId: 'other', name: 'Grade 1', code: 'G1' }
    await expect(inSchool(() => classes.create(input))).rejects.toThrow('academic session belonging to this school')
    tx.academicSession.findFirst.mockResolvedValue({ id: 's1' })
    await expect(inSchool(() => classes.create({ ...input, campusId: 'other' }))).rejects.toThrow('campus belonging to this school')
    expect(tx.schoolClass.create).not.toHaveBeenCalled()
  })

  it('returns 404 for sections of a class in another school', async () => {
    const { sections, tx } = setup()
    await expect(inSchool(() => sections.create('other-class', { name: 'A', code: 'A' }))).rejects.toBeInstanceOf(NotFoundException)
    await expect(inSchool(() => sections.list('other-class', { page: 1, pageSize: 20 }))).rejects.toBeInstanceOf(NotFoundException)
    expect(tx.schoolClass.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'other-class', instituteId: 'school-1', deletedAt: null } }))
  })
})
