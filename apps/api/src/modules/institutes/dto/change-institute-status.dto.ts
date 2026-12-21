import { IsEnum } from 'class-validator'
import { InstituteStatus } from '@prisma/client'

export class ChangeInstituteStatusDto {
  @IsEnum(InstituteStatus)
  status!: InstituteStatus
}
