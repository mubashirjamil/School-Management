import { Type } from 'class-transformer'
import { IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator'

/** Base query for every list endpoint. Extend it to add filters. */
export class PaginationQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page: number = 1
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize: number = 20
  @IsOptional() @IsString() @MaxLength(120) search?: string
  /** `field:asc` or `field:desc` */
  @IsOptional() @IsString() @Matches(/^[A-Za-z]+:(asc|desc)$/, { message: 'sort must look like "name:asc" or "name:desc"' }) sort?: string
}
