import { BadRequestException, ConflictException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { InstituteTransaction } from '../database/institute-transaction'
import type { PrismaService } from '../database/prisma.service'
import { AuditService } from './audit/audit.service'
import { paginate, parseSort } from './pagination/paginate'
import { requestContext } from './request-context'

describe('paginate and parseSort', () => {
  it('turns a page into skip/take and returns the shared shape', async () => {
    const find = jest.fn().mockResolvedValue(['a'])
    await expect(paginate({ page: 3, pageSize: 10 }, async () => 21, find)).resolves.toEqual({ items: ['a'], total: 21, page: 3, pageSize: 10 })
    expect(find).toHaveBeenCalledWith({ skip: 20, take: 10 })
  })

  it('sorts only by allowed fields, with an id tie-breaker', () => {
    expect(parseSort('name:desc', ['name'], [])).toEqual([{ name: 'desc' }, { id: 'asc' }])
    expect(parseSort(undefined, ['name'], [{ name: 'asc' }])).toEqual([{ name: 'asc' }, { id: 'asc' }])
    expect(() => parseSort('passwordHash:asc', ['name'], [])).toThrow(BadRequestException)
  })
})

describe('AuditService', () => {
  it('takes actor, school and IP from the request, not from the caller', async () => {
    const create = jest.fn()
    const audit = new AuditService({ auditLog: { create } } as unknown as PrismaService)
    await requestContext.run({ actorId: 'user-1', instituteId: 'school-1', ipAddress: '10.0.0.1' }, () => audit.record({ action: 'a.b.c', entityType: 'X', entityId: 'x-1' }))
    expect(create).toHaveBeenCalledWith({ data: { actorId: 'user-1', instituteId: 'school-1', ipAddress: '10.0.0.1', action: 'a.b.c', entityType: 'X', entityId: 'x-1', metadata: {} } })
  })

  it('refuses to write an entry without a known actor', async () => {
    const audit = new AuditService({ auditLog: { create: jest.fn() } } as unknown as PrismaService)
    await expect(audit.record({ action: 'a.b.c', entityType: 'X' })).rejects.toThrow('request context')
  })
})

describe('InstituteTransaction', () => {
  it('locks the caller school before working, and maps duplicates to 409', async () => {
    const order: string[] = []
    const tx = { $queryRaw: jest.fn(async (_sql: TemplateStringsArray, id: string) => { order.push(`lock ${id}`) }) }
    const prisma = { $transaction: (work: (client: typeof tx) => unknown) => work(tx) } as unknown as PrismaService
    const write = new InstituteTransaction(prisma)
    const inSchool = <T>(fn: () => T) => requestContext.run({ actorId: 'user-1', instituteId: 'school-1' }, fn)

    await inSchool(() => write.run('dup', async () => { order.push('work') }))
    expect(order).toEqual(['lock school-1', 'work'])

    const duplicate = new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'test' })
    await expect(inSchool(() => write.run('Already exists', async () => { throw duplicate }))).rejects.toEqual(new ConflictException('Already exists'))
  })
})
