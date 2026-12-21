import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query, Req } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import type { Request } from 'express'
import { CurrentUser } from '../../common/current-user.decorator'
import { RequirePermissions } from '../../common/auth-metadata'
import type { AuthPrincipal } from '../auth/auth.types'
import { ListSubscriptionsDto } from './dto/list-subscriptions.dto'
import { UpdateSubscriptionDto } from './dto/update-subscription.dto'
import { PlatformAdminService } from './platform-admin.service'

@ApiTags('Platform subscriptions')
@ApiBearerAuth()
@Controller('platform/subscriptions')
export class PlatformSubscriptionsController {
  constructor(private readonly platform: PlatformAdminService) {}

  @Get()
  @RequirePermissions('platform.subscriptions.view')
  @ApiOperation({ summary: 'List and filter platform subscriptions' })
  list(@Query() query: ListSubscriptionsDto) { return this.platform.listSubscriptions(query) }

  @Patch(':subscriptionId')
  @RequirePermissions('platform.subscriptions.manage')
  @ApiOperation({ summary: 'Update subscription status, plan, or end dates' })
  update(@Param('subscriptionId', ParseUUIDPipe) subscriptionId: string, @Body() input: UpdateSubscriptionDto, @CurrentUser() actor: AuthPrincipal, @Req() request: Request) {
    return this.platform.updateSubscription(subscriptionId, input, actor, request.ip)
  }
}
