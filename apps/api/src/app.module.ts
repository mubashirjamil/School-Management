import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { HealthModule } from './modules/health/health.module'
import { PrismaModule } from './database/prisma.module'
import { AuthModule } from './modules/auth/auth.module'
import { InstitutesModule } from './modules/institutes/institutes.module'
import { AcademicsModule } from './modules/academics/academics.module'
import { AuditModule } from './common/audit/audit.module'

@Module({ imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }), PrismaModule, AuditModule, HealthModule, AuthModule, InstitutesModule, AcademicsModule] })
export class AppModule {}
