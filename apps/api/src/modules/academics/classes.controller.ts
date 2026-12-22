import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/auth-metadata'
import { CreateClassDto, ListClassesDto, UpdateClassDto } from './dto/school-class.dto'
import { ClassesService } from './classes.service'

@ApiTags('Academics: classes')
@ApiBearerAuth()
@Controller('academics/classes')
export class ClassesController {
  constructor(private readonly service: ClassesService) {}

  @Get()
  @RequirePermissions('classes.view')
  @ApiOperation({ summary: 'List classes' })
  list(@Query() query: ListClassesDto) { return this.service.list(query) }

  @Get(':id')
  @RequirePermissions('classes.view')
  @ApiOperation({ summary: 'Get one class' })
  get(@Param('id', ParseUUIDPipe) id: string) { return this.service.get(id) }

  @Post()
  @RequirePermissions('classes.create')
  @ApiOperation({ summary: 'Create a class' })
  create(@Body() input: CreateClassDto) { return this.service.create(input) }

  @Patch(':id')
  @RequirePermissions('classes.edit')
  @ApiOperation({ summary: 'Update a class' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateClassDto) { return this.service.update(id, input) }

  @Delete(':id')
  @RequirePermissions('classes.delete')
  @ApiOperation({ summary: 'Delete a class that is no longer in use' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.service.remove(id) }
}
