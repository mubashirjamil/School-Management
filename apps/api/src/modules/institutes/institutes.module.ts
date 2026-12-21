import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module'
import { PlatformInstitutesController } from './platform-institutes.controller'
import { PlatformAdminService } from './platform-admin.service'
import { PlatformPlansController } from './platform-plans.controller'

@Module({ imports: [AuthModule], controllers: [PlatformInstitutesController, PlatformPlansController], providers: [PlatformAdminService] })
export class InstitutesModule {}
