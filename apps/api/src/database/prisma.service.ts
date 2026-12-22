import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // Prisma's defaults (2 s to start, 5 s to finish) are too tight for a hosted database in a distant
    // region, where each statement in an interactive transaction is a network round trip.
    super({ transactionOptions: { maxWait: 10_000, timeout: 15_000 } })
  }

  async onModuleInit() { await this.$connect() }
  async onModuleDestroy() { await this.$disconnect() }
}
