import { PartialType } from '@nestjs/swagger'
import { NullableText, RequiredText } from '../../../common/validation/fields'

export class CreateCampusDto {
  @RequiredText(120) name!: string
  @RequiredText(30) code!: string
  @NullableText(200) address?: string | null
}

export class UpdateCampusDto extends PartialType(CreateCampusDto, { skipNullProperties: false }) {}
