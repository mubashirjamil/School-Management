import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator'

export class UpdateInstituteDto {
  @IsOptional() @IsString() @MaxLength(160) name?: string
  @IsOptional() @IsString() @MaxLength(80) instituteType?: string
  @IsOptional() @IsEmail() @MaxLength(320) email?: string
  @IsOptional() @IsString() @MaxLength(40) phone?: string
  @IsOptional() @IsString() @MaxLength(160) slogan?: string
  @IsOptional() @IsString() @MaxLength(200) address?: string
  @IsOptional() @IsString() @MaxLength(100) city?: string
  @IsOptional() @IsString() @MaxLength(100) country?: string
  @IsOptional() @IsString() @MaxLength(12) currency?: string
  @IsOptional() @IsString() @MaxLength(80) timezone?: string
}
