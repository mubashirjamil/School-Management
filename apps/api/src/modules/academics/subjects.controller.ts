import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/auth-metadata'
import { CreateSubjectDto, ListSubjectsDto, UpdateSubjectDto } from './dto/subject.dto'
import { SubjectsService } from './subjects.service'

@ApiTags('Academics: subjects')
@ApiBearerAuth()
@Controller('academics/subjects')
export class SubjectsController {
  constructor(private readonly service: SubjectsService) {}

  @Get()
  @RequirePermissions('subjects.view')
  @ApiOperation({ summary: 'List subjects' })
  list(@Query() query: ListSubjectsDto) { return this.service.list(query) }

  @Get(':id')
  @RequirePermissions('subjects.view')
  @ApiOperation({ summary: 'Get one subject' })
  get(@Param('id', ParseUUIDPipe) id: string) { return this.service.get(id) }

  @Post()
  @RequirePermissions('subjects.create')
  @ApiOperation({ summary: 'Create a subject' })
  create(@Body() input: CreateSubjectDto) { return this.service.create(input) }

  @Patch(':id')
  @RequirePermissions('subjects.edit')
  @ApiOperation({ summary: 'Update a subject' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateSubjectDto) { return this.service.update(id, input) }

  @Delete(':id')
  @RequirePermissions('subjects.delete')
  @ApiOperation({ summary: 'Delete a subject that is no longer in use' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.service.remove(id) }
}
