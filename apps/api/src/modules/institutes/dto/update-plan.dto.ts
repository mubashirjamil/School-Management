import { Type } from 'class-transformer'
import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'

export class UpdatePlanDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(80) name?: string
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) monthlyPrice?: number
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) yearlyPrice?: number
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(365) trialDays?: number
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) studentLimit?: number | null
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) teacherLimit?: number | null
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) campusLimit?: number | null
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) storageLimitMb?: number | null
  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsString({ each: true }) features?: string[]
  @IsOptional() @IsBoolean() isActive?: boolean
}
