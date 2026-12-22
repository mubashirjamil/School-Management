import { ConflictException, Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { currentInstituteId } from '../common/request-context'
import { PrismaService } from './prisma.service'

@Injectable()
export class InstituteTransaction {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Runs setup-data writes for the caller's school one at a time. The row lock makes "check, then write"
   * rules (no overlapping sessions, not still in use) safe when two admins save at once. It does not block
   * inserts that merely reference the school. Not meant for high-volume writes such as attendance.
   */
  async run<T>(duplicateMessage: string, work: (tx: Prisma.TransactionClient, instituteId: string) => Promise<T>): Promise<T> {
    const instituteId = currentInstituteId()
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "Institute" WHERE "id" = ${instituteId}::uuid FOR NO KEY UPDATE`
        return work(tx, instituteId)
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException(duplicateMessage)
      throw error
    }
  }
}
