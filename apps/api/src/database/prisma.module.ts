import { Global, Module } from '@nestjs/common'
import { InstituteTransaction } from './institute-transaction'
import { PrismaService } from './prisma.service'

@Global()
@Module({ providers: [PrismaService, InstituteTransaction], exports: [PrismaService, InstituteTransaction] })
export class PrismaModule {}
