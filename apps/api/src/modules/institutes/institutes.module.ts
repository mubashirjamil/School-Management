import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module'
import { PlatformInstitutesController } from './platform-institutes.controller'

@Module({ imports: [AuthModule], controllers: [PlatformInstitutesController] })
export class InstitutesModule {}
