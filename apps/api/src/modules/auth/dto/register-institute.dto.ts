import { IsEmail, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator'

export class RegisterInstituteDto {
  @IsString() @Length(2, 120) instituteName!: string
  @IsString() @Length(2, 60) instituteType!: string
  @IsOptional() @IsString() @MaxLength(160) slogan?: string
  @IsEmail() @MaxLength(254) instituteEmail!: string
  @IsOptional() @IsString() @MaxLength(40) phone?: string
  @IsOptional() @IsString() @MaxLength(500) address?: string
  @IsOptional() @IsString() @MaxLength(100) city?: string
  @IsOptional() @IsString() @MaxLength(100) country?: string
  @IsString() @Length(2, 120) administratorName!: string
  @IsEmail() @MaxLength(254) administratorEmail!: string
  @IsString() @Length(10, 72) @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, { message: 'password must contain upper- and lower-case letters and a number' }) administratorPassword!: string
  @IsString() @Length(2, 80) planName!: string
}
