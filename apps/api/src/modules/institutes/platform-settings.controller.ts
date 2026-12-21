import { Body, Controller, Get, Patch, Req } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import type { Request } from 'express'
import { CurrentUser } from '../../common/current-user.decorator'
import { RequirePermissions } from '../../common/auth-metadata'
import type { AuthPrincipal } from '../auth/auth.types'
import { PlatformAdminService } from './platform-admin.service'
import { UpdatePlatformSettingsDto } from './dto/update-platform-settings.dto'

@ApiTags('Platform settings')
@ApiBearerAuth()
@Controller('platform/settings')
export class PlatformSettingsController {
  constructor(private readonly platform: PlatformAdminService) {}

  @Get()
  @RequirePermissions('platform.settings.manage')
  @ApiOperation({ summary: 'Get platform settings' })
  get() { return this.platform.getSettings() }

  @Patch()
  @RequirePermissions('platform.settings.manage')
  @ApiOperation({ summary: 'Update platform registration and trial settings' })
  update(@Body() input: UpdatePlatformSettingsDto, @CurrentUser() actor: AuthPrincipal, @Req() request: Request) { return this.platform.updateSettings(input, actor, request.ip) }
}
