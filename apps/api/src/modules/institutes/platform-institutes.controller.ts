import { Controller, Get, Param, ParseUUIDPipe, Patch, Query, Req } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import type { Request } from 'express'
import { CurrentUser } from '../../common/current-user.decorator'
import { RequirePermissions } from '../../common/auth-metadata'
import type { AuthPrincipal } from '../auth/auth.types'
import { AuthService } from '../auth/auth.service'
import { ListInstitutesDto } from './dto/list-institutes.dto'

@ApiTags('Platform institutes')
@ApiBearerAuth()
@Controller('platform/institutes')
export class PlatformInstitutesController {
  constructor(private readonly auth: AuthService) {}

  @Get()
  @RequirePermissions('platform.institutes.view')
  @ApiOperation({ summary: 'List and filter platform institutes (Universal Admin)' })
  list(@Query() query: ListInstitutesDto) {
    return this.auth.listInstitutes(query)
  }

  @Patch(':instituteId/approve')
  @RequirePermissions('platform.institutes.approve')
  @ApiOperation({ summary: 'Approve a pending institute registration (Universal Admin)' })
  approve(@Param('instituteId', ParseUUIDPipe) instituteId: string, @CurrentUser() actor: AuthPrincipal, @Req() request: Request) {
    return this.auth.approveInstitute(instituteId, actor, request)
  }

  @Patch(':instituteId/reject')
  @RequirePermissions('platform.institutes.reject')
  @ApiOperation({ summary: 'Reject a pending institute registration (Universal Admin)' })
  reject(@Param('instituteId', ParseUUIDPipe) instituteId: string, @CurrentUser() actor: AuthPrincipal, @Req() request: Request) {
    return this.auth.rejectInstitute(instituteId, actor, request)
  }
}
