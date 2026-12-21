import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query, Req } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import type { Request } from 'express'
import { CurrentUser } from '../../common/current-user.decorator'
import { RequirePermissions } from '../../common/auth-metadata'
import type { AuthPrincipal } from '../auth/auth.types'
import { AuthService } from '../auth/auth.service'
import { ListInstitutesDto } from './dto/list-institutes.dto'
import { PlatformAdminService } from './platform-admin.service'
import { UpdateInstituteDto } from './dto/update-institute.dto'
import { ChangeInstituteStatusDto } from './dto/change-institute-status.dto'

@ApiTags('Platform institutes')
@ApiBearerAuth()
@Controller('platform/institutes')
export class PlatformInstitutesController {
  constructor(private readonly auth: AuthService, private readonly platform: PlatformAdminService) {}

  @Get()
  @RequirePermissions('platform.institutes.view')
  @ApiOperation({ summary: 'List and filter platform institutes (Universal Admin)' })
  list(@Query() query: ListInstitutesDto) {
    return this.auth.listInstitutes(query)
  }

  @Get(':instituteId')
  @RequirePermissions('platform.institutes.view')
  @ApiOperation({ summary: 'Get platform institute details (Universal Admin)' })
  get(@Param('instituteId', ParseUUIDPipe) instituteId: string) {
    return this.platform.getInstitute(instituteId)
  }

  @Patch(':instituteId')
  @RequirePermissions('platform.institutes.edit')
  @ApiOperation({ summary: 'Edit institute profile fields (Universal Admin)' })
  update(@Param('instituteId', ParseUUIDPipe) instituteId: string, @Body() input: UpdateInstituteDto, @CurrentUser() actor: AuthPrincipal, @Req() request: Request) {
    return this.platform.updateInstitute(instituteId, input, actor, request)
  }

  @Patch(':instituteId/status')
  @RequirePermissions('platform.institutes.manage')
  @ApiOperation({ summary: 'Activate or suspend an institute (Universal Admin)' })
  changeStatus(@Param('instituteId', ParseUUIDPipe) instituteId: string, @Body() input: ChangeInstituteStatusDto, @CurrentUser() actor: AuthPrincipal, @Req() request: Request) {
    return this.platform.setInstituteStatus(instituteId, input.status, actor, request)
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
