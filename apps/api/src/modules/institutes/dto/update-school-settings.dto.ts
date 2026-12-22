import { IsEmail, IsISO4217CurrencyCode, IsOptional, IsTimeZone, IsUrl, MaxLength } from 'class-validator'
import { NullableText, Omittable, RequiredText } from '../../../common/validation/fields'

export class UpdateSchoolSettingsDto {
  @Omittable() @RequiredText(160) name?: string
  @Omittable() @RequiredText(80) instituteType?: string
  @Omittable() @IsEmail() @MaxLength(320) email?: string
  @NullableText(40) phone?: string | null
  @NullableText(100) country?: string | null
  @NullableText(100) city?: string | null
  @NullableText(200) address?: string | null
  @NullableText(160) slogan?: string | null
  /** IANA time zone, e.g. `Asia/Karachi` */
  @Omittable() @IsTimeZone() timezone?: string
  /** ISO 4217 code, e.g. `PKR` */
  @Omittable() @IsISO4217CurrencyCode() currency?: string
  @IsOptional() @IsUrl({ protocols: ['https', 'http'], require_protocol: true }) @MaxLength(500) logoUrl?: string | null
}
