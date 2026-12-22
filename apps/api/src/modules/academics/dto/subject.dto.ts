import { PartialType } from '@nestjs/swagger'
import { IsOptional, IsString, MaxLength } from 'class-validator'
import { PaginationQueryDto } from '../../../common/pagination/pagination-query.dto'
import { Omittable, RequiredText } from '../../../common/validation/fields'

export class CreateSubjectDto {
  @RequiredText(120) name!: string
  @RequiredText(30) code!: string
  /** Defaults to `CORE` */
  @Omittable() @RequiredText(40) category?: string
}

export class UpdateSubjectDto extends PartialType(CreateSubjectDto, { skipNullProperties: false }) {}

export class ListSubjectsDto extends PaginationQueryDto {
  @IsOptional() @IsString() @MaxLength(40) category?: string
}
