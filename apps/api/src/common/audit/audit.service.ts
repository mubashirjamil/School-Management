import { Injectable } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../../database/prisma.service'
import { requestContext } from '../request-context'

export type AuditEntry = {
  /** `<area>.<entity>.<verb>`, e.g. `academics.class.created`. */
  action: string
  entityType: string
  entityId?: string
  metadata?: Prisma.InputJsonObject
  /** Only for platform actions on a school; otherwise the caller's own school is used. */
  instituteId?: string
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /** Records an action by the current caller. Pass the transaction client so the entry commits with the change. */
  async record(entry: AuditEntry, client: Pick<Prisma.TransactionClient, 'auditLog'> = this.prisma) {
    const context = requestContext.getStore()
    if (!context) throw new Error('Audit entries need an authenticated request context')
    await client.auditLog.create({ data: {
      instituteId: entry.instituteId ?? context.instituteId,
      actorId: context.actorId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      ipAddress: context.ipAddress,
      metadata: entry.metadata ?? {},
    } })
  }
}

/** Names of the fields a PATCH actually sent. DTO instances also carry omitted fields as `undefined`. */
export function changedFields(input: object): string[] {
  return Object.entries(input).filter(([, value]) => value !== undefined).map(([key]) => key)
}
