import { IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator'
import { SubscriptionStatus } from '@prisma/client'

export class UpdateSubscriptionDto {
  @IsOptional() @IsEnum(SubscriptionStatus) status?: SubscriptionStatus
  @IsOptional() @IsUUID() planId?: string
  @IsOptional() @IsDateString() endsAt?: string | null
  @IsOptional() @IsDateString() trialEndsAt?: string | null
}
