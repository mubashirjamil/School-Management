import { Controller, Get } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/auth-metadata'
import { PlatformAdminService } from './platform-admin.service'

@ApiTags('Platform overview')
@ApiBearerAuth()
@Controller('platform/overview')
export class PlatformOverviewController {
  constructor(private readonly platform: PlatformAdminService) {}

  @Get()
  @RequirePermissions('platform.overview.view')
  @ApiOperation({ summary: 'Get live platform overview metrics' })
  overview() { return this.platform.getOverview() }
}
