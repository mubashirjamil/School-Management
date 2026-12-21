import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module'
import { PlatformInstitutesController } from './platform-institutes.controller'
import { PlatformAdminService } from './platform-admin.service'
import { PlatformPlansController } from './platform-plans.controller'
import { PlatformOverviewController } from './platform-overview.controller'
import { PlatformSettingsController } from './platform-settings.controller'
import { PlatformAuditController } from './platform-audit.controller'

@Module({ imports: [AuthModule], controllers: [PlatformInstitutesController, PlatformPlansController, PlatformOverviewController, PlatformSettingsController, PlatformAuditController], providers: [PlatformAdminService] })
export class InstitutesModule {}
