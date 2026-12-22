import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/auth-metadata'
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto'
import { CreateSectionDto, UpdateSectionDto } from './dto/section.dto'
import { SectionsService } from './sections.service'

@ApiTags('Academics: sections')
@ApiBearerAuth()
@Controller('academics/classes/:classId/sections')
export class SectionsController {
  constructor(private readonly service: SectionsService) {}

  @Get()
  @RequirePermissions('classes.view')
  @ApiOperation({ summary: 'List sections of a class' })
  list(@Param('classId', ParseUUIDPipe) classId: string, @Query() query: PaginationQueryDto) { return this.service.list(classId, query) }

  @Post()
  @RequirePermissions('classes.create')
  @ApiOperation({ summary: 'Create a section in a class' })
  create(@Param('classId', ParseUUIDPipe) classId: string, @Body() input: CreateSectionDto) { return this.service.create(classId, input) }

  @Patch(':id')
  @RequirePermissions('classes.edit')
  @ApiOperation({ summary: 'Update a section' })
  update(@Param('classId', ParseUUIDPipe) classId: string, @Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateSectionDto) { return this.service.update(classId, id, input) }

  @Delete(':id')
  @RequirePermissions('classes.delete')
  @ApiOperation({ summary: 'Delete a section' })
  remove(@Param('classId', ParseUUIDPipe) classId: string, @Param('id', ParseUUIDPipe) id: string) { return this.service.remove(classId, id) }
}
