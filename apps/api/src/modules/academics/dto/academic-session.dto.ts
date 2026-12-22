import { applyDecorators } from '@nestjs/common'
import { PartialType } from '@nestjs/swagger'
import { IsISO8601, Matches } from 'class-validator'
import { RequiredText } from '../../../common/validation/fields'

const CalendarDate = () => applyDecorators(
  Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '$property must be a date like 2026-04-01' }),
  IsISO8601({ strict: true }, { message: '$property must be a real calendar date' }),
)

export class CreateAcademicSessionDto {
  @RequiredText(80) name!: string
  /** First day of the session, `YYYY-MM-DD` */
  @CalendarDate() startsAt!: string
  /** Last day of the session (inclusive), `YYYY-MM-DD` */
  @CalendarDate() endsAt!: string
}

export class UpdateAcademicSessionDto extends PartialType(CreateAcademicSessionDto, { skipNullProperties: false }) {}
