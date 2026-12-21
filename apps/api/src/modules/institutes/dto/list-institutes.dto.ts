import { Type } from 'class-transformer'
import { IsEnum, IsInt, IsOptional, IsString, Max, Min, MaxLength } from 'class-validator'
import { InstituteStatus } from '@prisma/client'

export class ListInstitutesDto {
  @IsOptional()
  @IsEnum(InstituteStatus)
  status?: InstituteStatus

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20
}
