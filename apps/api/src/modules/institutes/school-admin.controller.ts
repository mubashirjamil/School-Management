import { Body, Controller, Get, Patch } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/auth-metadata'
import { UpdateSchoolSettingsDto } from './dto/update-school-settings.dto'
import { SchoolAdminService } from './school-admin.service'

@ApiTags('School settings')
@ApiBearerAuth()
@Controller('school-admin/settings')
export class SchoolAdminController {
  constructor(private readonly service: SchoolAdminService) {}

  @Get()
  @RequirePermissions('school.settings.view')
  @ApiOperation({ summary: 'Get the profile and settings of the current school' })
  settings() { return this.service.settings() }

  @Patch()
  @RequirePermissions('school.settings.manage')
  @ApiOperation({ summary: 'Update the profile and settings of the current school' })
  updateSettings(@Body() input: UpdateSchoolSettingsDto) { return this.service.updateSettings(input) }
}
