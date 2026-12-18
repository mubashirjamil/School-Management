import { Controller, Get } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import type { ApiHealth } from '@school/shared'

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Check API process health' })
  check(): ApiHealth {
    return { status: 'ok', timestamp: new Date().toISOString(), service: 'school-api' }
  }
}
