import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/auth-metadata'
import { CreatePlanDto } from './dto/create-plan.dto'
import { UpdatePlanDto } from './dto/update-plan.dto'
import { PlatformAdminService } from './platform-admin.service'
import { CurrentUser } from '../../common/current-user.decorator'
import type { AuthPrincipal } from '../auth/auth.types'
import type { Request } from 'express'

@ApiTags('Platform plans')
@ApiBearerAuth()
@Controller('platform/plans')
export class PlatformPlansController {
  constructor(private readonly platform: PlatformAdminService) {}

  @Get()
  @RequirePermissions('platform.plans.view')
  @ApiOperation({ summary: 'List platform subscription plans' })
  list() { return this.platform.listPlans() }

  @Post()
  @RequirePermissions('platform.plans.manage')
  @ApiOperation({ summary: 'Create a subscription plan' })
  create(@Body() input: CreatePlanDto, @CurrentUser() actor: AuthPrincipal, @Req() request: Request) { return this.platform.createPlan(input, actor, request.ip) }

  @Patch(':planId')
  @RequirePermissions('platform.plans.manage')
  @ApiOperation({ summary: 'Update a subscription plan' })
  update(@Param('planId', ParseUUIDPipe) planId: string, @Body() input: UpdatePlanDto, @CurrentUser() actor: AuthPrincipal, @Req() request: Request) { return this.platform.updatePlan(planId, input, actor, request.ip) }
}
