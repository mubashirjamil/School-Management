import { Module } from '@nestjs/common'
import { AcademicSessionsController } from './academic-sessions.controller'
import { AcademicSessionsService } from './academic-sessions.service'
import { CampusesController } from './campuses.controller'
import { CampusesService } from './campuses.service'
import { ClassesController } from './classes.controller'
import { ClassesService } from './classes.service'
import { SectionsController } from './sections.controller'
import { SectionsService } from './sections.service'
import { SubjectsController } from './subjects.controller'
import { SubjectsService } from './subjects.service'

@Module({
  controllers: [CampusesController, AcademicSessionsController, ClassesController, SectionsController, SubjectsController],
  providers: [CampusesService, AcademicSessionsService, ClassesService, SectionsService, SubjectsService],
})
export class AcademicsModule {}
