import { Type } from 'class-transformer'
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator'

export class UpdatePlatformSettingsDto {
  @IsOptional() @IsBoolean() registrationRequiresApproval?: boolean
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(365) defaultTrialDays?: number
}
