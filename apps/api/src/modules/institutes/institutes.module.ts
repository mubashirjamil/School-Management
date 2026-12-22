import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module'
import { PlatformInstitutesController } from './platform-institutes.controller'
import { PlatformAdminService } from './platform-admin.service'
import { PlatformPlansController } from './platform-plans.controller'
import { PlatformOverviewController } from './platform-overview.controller'
import { PlatformSettingsController } from './platform-settings.controller'
import { PlatformAuditController } from './platform-audit.controller'
import { PlatformSubscriptionsController } from './platform-subscriptions.controller'
import { SchoolAdminController } from './school-admin.controller'
import { SchoolAdminService } from './school-admin.service'

@Module({ imports: [AuthModule], controllers: [PlatformInstitutesController, PlatformPlansController, PlatformOverviewController, PlatformSettingsController, PlatformAuditController, PlatformSubscriptionsController, SchoolAdminController], providers: [PlatformAdminService, SchoolAdminService] })
export class InstitutesModule {}
