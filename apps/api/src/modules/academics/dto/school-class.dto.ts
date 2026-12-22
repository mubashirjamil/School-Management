import { OmitType, PartialType } from '@nestjs/swagger'
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator'
import { PaginationQueryDto } from '../../../common/pagination/pagination-query.dto'
import { Omittable, RequiredText } from '../../../common/validation/fields'

export class CreateClassDto {
  @IsUUID() academicSessionId!: string
  @IsOptional() @IsUUID() campusId?: string | null
  @RequiredText(80) name!: string
  @RequiredText(30) code!: string
  @Omittable() @IsInt() @Min(0) @Max(10_000) sortOrder?: number
  @IsOptional() @IsInt() @Min(1) @Max(10_000) capacity?: number | null
}

/** A class stays in its academic session: moving it would rewrite history. Create a new class instead. */
export class UpdateClassDto extends PartialType(OmitType(CreateClassDto, ['academicSessionId'] as const), { skipNullProperties: false }) {}

export class ListClassesDto extends PaginationQueryDto {
  @IsOptional() @IsUUID() academicSessionId?: string
  @IsOptional() @IsUUID() campusId?: string
}
