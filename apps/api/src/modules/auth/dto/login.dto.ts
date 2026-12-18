import { IsEmail, IsOptional, IsString, Length, MaxLength } from 'class-validator'

export class LoginDto {
  @IsEmail() @MaxLength(254) email!: string
  @IsString() @Length(1, 72) password!: string
  @IsOptional() @IsString() @Length(2, 120) instituteSlug?: string
}
