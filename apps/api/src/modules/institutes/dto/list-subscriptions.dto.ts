import { Type } from 'class-transformer'
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'
import { SubscriptionStatus } from '@prisma/client'

export class ListSubscriptionsDto {
  @IsOptional() @IsEnum(SubscriptionStatus) status?: SubscriptionStatus
  @IsOptional() @IsString() @MaxLength(120) search?: string
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20
}
