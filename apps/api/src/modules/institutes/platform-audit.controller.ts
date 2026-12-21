import { Controller, Get, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/auth-metadata'
import { ListAuditLogsDto } from './dto/list-audit-logs.dto'
import { PlatformAdminService } from './platform-admin.service'

@ApiTags('Platform audit')
@ApiBearerAuth()
@Controller('platform/audit-logs')
export class PlatformAuditController {
  constructor(private readonly platform: PlatformAdminService) {}

  @Get()
  @RequirePermissions('platform.audit.view')
  @ApiOperation({ summary: 'Search platform audit logs' })
  list(@Query() query: ListAuditLogsDto) { return this.platform.listAuditLogs(query) }
}
