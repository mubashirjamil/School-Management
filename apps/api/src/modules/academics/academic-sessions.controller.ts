import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/auth-metadata'
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto'
import { CreateAcademicSessionDto, UpdateAcademicSessionDto } from './dto/academic-session.dto'
import { AcademicSessionsService } from './academic-sessions.service'

@ApiTags('Academics: academic sessions')
@ApiBearerAuth()
@Controller('academics/sessions')
export class AcademicSessionsController {
  constructor(private readonly service: AcademicSessionsService) {}

  @Get()
  @RequirePermissions('sessions.view')
  @ApiOperation({ summary: 'List academic sessions' })
  list(@Query() query: PaginationQueryDto) { return this.service.list(query) }

  @Get(':id')
  @RequirePermissions('sessions.view')
  @ApiOperation({ summary: 'Get one session' })
  get(@Param('id', ParseUUIDPipe) id: string) { return this.service.get(id) }

  @Post()
  @RequirePermissions('sessions.create')
  @ApiOperation({ summary: 'Create a session' })
  create(@Body() input: CreateAcademicSessionDto) { return this.service.create(input) }

  @Patch(':id')
  @RequirePermissions('sessions.edit')
  @ApiOperation({ summary: 'Update a session' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateAcademicSessionDto) { return this.service.update(id, input) }

  @Post(':id/current')
  @HttpCode(200)
  @RequirePermissions('sessions.edit')
  @ApiOperation({ summary: 'Make this the current academic session' })
  setCurrent(@Param('id', ParseUUIDPipe) id: string) { return this.service.setCurrent(id) }

  @Delete(':id')
  @RequirePermissions('sessions.delete')
  @ApiOperation({ summary: 'Delete a session that is no longer in use' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.service.remove(id) }
}
