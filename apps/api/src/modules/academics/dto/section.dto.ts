import { PartialType } from '@nestjs/swagger'
import { IsInt, IsOptional, Max, Min } from 'class-validator'
import { RequiredText } from '../../../common/validation/fields'

export class CreateSectionDto {
  @RequiredText(80) name!: string
  @RequiredText(30) code!: string
  @IsOptional() @IsInt() @Min(1) @Max(10_000) capacity?: number | null
}

export class UpdateSectionDto extends PartialType(CreateSectionDto, { skipNullProperties: false }) {}
