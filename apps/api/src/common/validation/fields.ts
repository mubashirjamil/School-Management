import { applyDecorators } from '@nestjs/common'
import { Transform } from 'class-transformer'
import { IsNotEmpty, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator'

/** The field may be left out, but an explicit `null` is rejected. Use for columns that are NOT NULL. */
export const Omittable = () => ValidateIf((_object, value) => value !== undefined)

/** Required text: trimmed, not blank. */
export const RequiredText = (maxLength: number) => applyDecorators(
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
  IsString(), IsNotEmpty(), MaxLength(maxLength),
)

/** Optional text that can be cleared: trimmed, and a blank value is stored as null. */
export const NullableText = (maxLength: number) => applyDecorators(
  Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value)),
  IsOptional(), IsString(), MaxLength(maxLength),
)
