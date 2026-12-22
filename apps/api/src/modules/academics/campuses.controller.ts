import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/auth-metadata'
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto'
import { CreateCampusDto, UpdateCampusDto } from './dto/campus.dto'
import { CampusesService } from './campuses.service'

@ApiTags('Academics: campuses')
@ApiBearerAuth()
@Controller('academics/campuses')
export class CampusesController {
  constructor(private readonly service: CampusesService) {}

  @Get()
  @RequirePermissions('campuses.view')
  @ApiOperation({ summary: 'List campuses' })
  list(@Query() query: PaginationQueryDto) { return this.service.list(query) }

  @Get(':id')
  @RequirePermissions('campuses.view')
  @ApiOperation({ summary: 'Get one campus' })
  get(@Param('id', ParseUUIDPipe) id: string) { return this.service.get(id) }

  @Post()
  @RequirePermissions('campuses.create')
  @ApiOperation({ summary: 'Create a campus' })
  create(@Body() input: CreateCampusDto) { return this.service.create(input) }

  @Patch(':id')
  @RequirePermissions('campuses.edit')
  @ApiOperation({ summary: 'Update a campus' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateCampusDto) { return this.service.update(id, input) }

  @Delete(':id')
  @RequirePermissions('campuses.delete')
  @ApiOperation({ summary: 'Delete a campus that is no longer in use' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.service.remove(id) }
}
