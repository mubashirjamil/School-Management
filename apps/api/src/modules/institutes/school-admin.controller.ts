import { Body, Controller, Get, Patch, Post, Delete, Param, Req } from '@nestjs/common'
import type { Request } from 'express'
import { RequirePermissions } from '../../common/auth-metadata'
import { CurrentUser } from '../../common/current-user.decorator'
import type { AuthPrincipal } from '../auth/auth.types'
import { SchoolAdminService } from './school-admin.service'

@Controller('school-admin')
@RequirePermissions('school.settings.manage')
export class SchoolAdminController {
  constructor(private readonly service: SchoolAdminService) {}
  @Get('settings') settings(@CurrentUser() user: AuthPrincipal) { return this.service.settings(user) }
  @Patch('settings') updateSettings(@CurrentUser() user: AuthPrincipal, @Body() body: Record<string, unknown>, @Req() req: Request) { return this.service.updateSettings(user, body, req.ip) }
  @Get('campuses') campuses(@CurrentUser() user: AuthPrincipal) { return this.service.list(user, 'campus') }
  @Post('campuses') createCampus(@CurrentUser() user: AuthPrincipal, @Body() body: Record<string, unknown>, @Req() req: Request) { return this.service.create(user, 'campus', body, req.ip) }
  @Delete('campuses/:id') deleteCampus(@CurrentUser() user: AuthPrincipal, @Param('id') id: string, @Req() req: Request) { return this.service.remove(user, 'campus', id, req.ip) }
  @Get('sessions') sessions(@CurrentUser() user: AuthPrincipal) { return this.service.list(user, 'academicSession') }
  @Post('sessions') createSession(@CurrentUser() user: AuthPrincipal, @Body() body: Record<string, unknown>, @Req() req: Request) { return this.service.create(user, 'academicSession', body, req.ip) }
  @Post('sessions/:id/current') setCurrent(@CurrentUser() user: AuthPrincipal, @Param('id') id: string, @Req() req: Request) { return this.service.setCurrentSession(user, id, req.ip) }
  @Delete('sessions/:id') deleteSession(@CurrentUser() user: AuthPrincipal, @Param('id') id: string, @Req() req: Request) { return this.service.remove(user, 'academicSession', id, req.ip) }
  @Get('classes') classes(@CurrentUser() user: AuthPrincipal) { return this.service.list(user, 'schoolClass') }
  @Post('classes') createClass(@CurrentUser() user: AuthPrincipal, @Body() body: Record<string, unknown>, @Req() req: Request) { return this.service.create(user, 'schoolClass', body, req.ip) }
  @Delete('classes/:id') deleteClass(@CurrentUser() user: AuthPrincipal, @Param('id') id: string, @Req() req: Request) { return this.service.remove(user, 'schoolClass', id, req.ip) }
  @Get('subjects') subjects(@CurrentUser() user: AuthPrincipal) { return this.service.list(user, 'subject') }
  @Post('subjects') createSubject(@CurrentUser() user: AuthPrincipal, @Body() body: Record<string, unknown>, @Req() req: Request) { return this.service.create(user, 'subject', body, req.ip) }
  @Delete('subjects/:id') deleteSubject(@CurrentUser() user: AuthPrincipal, @Param('id') id: string, @Req() req: Request) { return this.service.remove(user, 'subject', id, req.ip) }
}
