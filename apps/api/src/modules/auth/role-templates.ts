import type { PlatformRole } from '@school/shared'
import { permissionActions, schoolPermissionKeys, type SchoolPermissionKey } from './permission-catalog'

export type SchoolRoleKey = Exclude<PlatformRole, 'UNIVERSAL_ADMIN'>
export type RoleTemplate = { key: SchoolRoleKey; name: string; description: string; permissions: SchoolPermissionKey[] }

const portal = schoolPermissionKeys.filter((key) => key.startsWith('portal.'))
const everythingInSchool = schoolPermissionKeys.filter((key) => !key.startsWith('portal.'))
const actionPattern = new RegExp(`\\.(${permissionActions.join('|')})$`)
const areaOf = (key: string) => key.replace(actionPattern, '')

/** Every permission of the named areas. */
const all = (...areas: string[]) => everythingInSchool.filter((key) => areas.includes(areaOf(key)))

const staffBasics: SchoolPermissionKey[] = ['dashboard.view', 'announcements.view', 'notifications.view', 'leave.view', 'leave.create', 'complaints.view', 'complaints.create']
const schoolStructure: SchoolPermissionKey[] = ['campuses.view', 'sessions.view', 'classes.view', 'subjects.view']

/**
 * The system roles every school starts with. Which *records* someone sees (a teacher's own classes, a
 * parent's own children) is enforced in the service queries; these keys only say which actions exist for them.
 */
export const roleTemplates: RoleTemplate[] = [
  { key: 'SCHOOL_ADMIN', name: 'School Admin', description: 'Full access to this institute', permissions: everythingInSchool },
  {
    key: 'PRINCIPAL', name: 'Principal', description: 'Oversees academics, staff and results, and approves requests',
    permissions: [
      ...staffBasics, 'school.settings.view', 'users.view', 'roles.view',
      ...all('campuses', 'sessions', 'classes', 'subjects', 'students', 'students.medical', 'guardians', 'employees', 'timetable', 'attendance', 'homework', 'diary', 'exams', 'questions', 'marks', 'results', 'reports', 'documents'),
      'leave.approve', 'complaints.edit', 'complaints.manage', 'announcements.create', 'announcements.edit', 'announcements.delete', 'notifications.create',
      'fees.view', 'vouchers.view', 'payments.view', 'accounts.view', 'expenses.view', 'expenses.approve', 'payroll.view', 'payroll.approve',
    ],
  },
  {
    key: 'HEAD_TEACHER', name: 'Head Teacher', description: 'Runs day-to-day teaching, timetables, exams and results',
    permissions: [
      ...staffBasics, ...schoolStructure,
      'students.view', 'students.edit', 'students.export', 'students.print', 'guardians.view', 'employees.view',
      ...all('timetable', 'homework', 'diary', 'exams', 'questions', 'marks', 'results', 'reports'),
      'attendance.view', 'attendance.create', 'attendance.edit', 'attendance.approve', 'attendance.export', 'attendance.print',
      'leave.approve', 'complaints.edit', 'announcements.create', 'announcements.edit', 'notifications.create', 'documents.view', 'documents.create', 'documents.print',
    ],
  },
  {
    key: 'TEACHER', name: 'Teacher', description: 'Teaches assigned classes: attendance, homework, diary and marks',
    permissions: [
      ...staffBasics, ...schoolStructure,
      'students.view', 'guardians.view', 'timetable.view', 'timetable.print',
      'attendance.view', 'attendance.create', 'attendance.edit', 'attendance.print',
      ...all('homework', 'diary'), 'exams.view', 'questions.view', 'questions.create', 'questions.edit',
      'marks.view', 'marks.create', 'marks.edit', 'results.view', 'results.print', 'documents.view',
    ],
  },
  {
    key: 'ACCOUNTANT', name: 'Accountant', description: 'Manages fees, payments, expenses and payroll',
    permissions: [
      ...staffBasics, ...schoolStructure, 'students.view', 'guardians.view', 'employees.view',
      ...all('fees', 'vouchers', 'accounts', 'reports'),
      'payments.view', 'payments.create', 'payments.edit', 'payments.export', 'payments.print',
      'expenses.view', 'expenses.create', 'expenses.edit', 'expenses.export',
      'payroll.view', 'payroll.create', 'payroll.edit', 'payroll.export', 'payroll.print', 'documents.view', 'documents.print',
    ],
  },
  {
    key: 'RECEPTIONIST', name: 'Receptionist', description: 'Front desk: admissions, guardians, enquiries and complaints',
    permissions: [
      ...staffBasics, ...schoolStructure,
      'students.view', 'students.create', 'students.edit', 'students.print', 'guardians.view', 'guardians.create', 'guardians.edit',
      'employees.view', 'timetable.view', 'attendance.view', 'complaints.edit', 'vouchers.view', 'vouchers.print', 'documents.view', 'documents.create', 'documents.print',
    ],
  },
  { key: 'PARENT', name: 'Parent', description: 'Sees the records of their own children', permissions: [...portal, 'announcements.view', 'notifications.view'] },
  { key: 'STUDENT', name: 'Student', description: 'Sees their own records', permissions: [...portal.filter((key) => key !== 'portal.fees.view'), 'announcements.view', 'notifications.view'] },
]
