import 'reflect-metadata'
import { ValidationPipe, type Type } from '@nestjs/common'
import { UpdateSchoolSettingsDto } from '../../institutes/dto/update-school-settings.dto'
import { CreateAcademicSessionDto } from './academic-session.dto'
import { CreateCampusDto, UpdateCampusDto } from './campus.dto'
import { UpdateClassDto } from './school-class.dto'

// Same options as main.ts
const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })
const check = (metatype: Type, value: object) => pipe.transform(value, { type: 'body', metatype })

describe('Academics request validation', () => {
  it('trims text and stores a blank optional field as null', async () => {
    await expect(check(CreateCampusDto, { name: ' Main ', code: 'M', address: '  ' })).resolves.toMatchObject({ name: 'Main', code: 'M', address: null })
  })

  it.each([
    ['unknown field', CreateCampusDto, { name: 'Main', code: 'M', instituteId: 'other-school' }],
    ['blank name', CreateCampusDto, { name: '   ', code: 'M' }],
    ['null for a required column', UpdateCampusDto, { name: null }],
    ['impossible date', CreateAcademicSessionDto, { name: 'x', startsAt: '2026-02-30', endsAt: '2027-01-01' }],
    ['date with a time', CreateAcademicSessionDto, { name: 'x', startsAt: '2026-02-01T10:00:00Z', endsAt: '2027-01-01' }],
    ['moving a class to another session', UpdateClassDto, { academicSessionId: '7f3c0f5e-52a5-4b8e-9d6b-0c8f5a3f2b11' }],
    ['unknown time zone', UpdateSchoolSettingsDto, { timezone: 'Mars/Base' }],
    ['script logo URL', UpdateSchoolSettingsDto, { logoUrl: 'javascript:alert(1)' }],
  ])('rejects %s', async (_label, type, body) => {
    await expect(check(type, body)).rejects.toMatchObject({ status: 400 })
  })

  it('accepts a partial update and clearing nullable fields', async () => {
    await expect(check(UpdateClassDto, { capacity: null, campusId: null })).resolves.toMatchObject({ capacity: null, campusId: null })
    await expect(check(UpdateSchoolSettingsDto, { timezone: 'Asia/Karachi', currency: 'PKR' })).resolves.toMatchObject({ currency: 'PKR' })
  })
})
