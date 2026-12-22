/**
 * Every permission in the system. Keys are `<area>.<action>`.
 *
 * Adding one: put the action on its area here, give it to the right roles in `role-templates.ts`,
 * then run `npm run db:seed` (it adds the key and grants it to the matching roles of every school).
 * An action never implies another: `users.manage` does not include `users.view`.
 */
export const permissionActions = ['view', 'create', 'edit', 'delete', 'approve', 'export', 'print', 'manage'] as const
export type PermissionAction = (typeof permissionActions)[number]

const defineAreas = <const T extends ReadonlyArray<{ area: string; label: string; actions: readonly PermissionAction[] }>>(areas: T) => areas

export const permissionAreas = defineAreas([
  { area: 'dashboard', label: 'dashboards', actions: ['view'] },
  { area: 'school.settings', label: 'school settings', actions: ['view', 'manage'] },
  { area: 'campuses', label: 'campuses', actions: ['view', 'create', 'edit', 'delete'] },
  { area: 'sessions', label: 'academic sessions', actions: ['view', 'create', 'edit', 'delete'] },
  { area: 'classes', label: 'classes and sections', actions: ['view', 'create', 'edit', 'delete'] },
  { area: 'subjects', label: 'subjects', actions: ['view', 'create', 'edit', 'delete'] },
  { area: 'users', label: 'school users', actions: ['view', 'create', 'edit', 'delete', 'manage'] },
  { area: 'roles', label: 'roles and their permissions', actions: ['view', 'manage'] },
  { area: 'students', label: 'student records', actions: ['view', 'create', 'edit', 'delete', 'export', 'print'] },
  { area: 'students.medical', label: 'student medical records', actions: ['view', 'edit'] },
  { area: 'guardians', label: 'guardians', actions: ['view', 'create', 'edit', 'delete'] },
  { area: 'employees', label: 'employee records', actions: ['view', 'create', 'edit', 'delete', 'export', 'print'] },
  { area: 'timetable', label: 'timetables', actions: ['view', 'create', 'edit', 'delete', 'print'] },
  { area: 'attendance', label: 'attendance', actions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'print'] },
  { area: 'homework', label: 'homework', actions: ['view', 'create', 'edit', 'delete'] },
  { area: 'diary', label: 'diary entries', actions: ['view', 'create', 'edit', 'delete'] },
  { area: 'exams', label: 'exams', actions: ['view', 'create', 'edit', 'delete', 'print'] },
  { area: 'questions', label: 'the question bank', actions: ['view', 'create', 'edit', 'delete'] },
  { area: 'marks', label: 'marks', actions: ['view', 'create', 'edit', 'approve'] },
  { area: 'results', label: 'results', actions: ['view', 'approve', 'export', 'print'] },
  { area: 'fees', label: 'fee structures', actions: ['view', 'create', 'edit', 'delete'] },
  { area: 'vouchers', label: 'fee vouchers', actions: ['view', 'create', 'edit', 'delete', 'export', 'print'] },
  { area: 'payments', label: 'fee payments', actions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'print'] },
  { area: 'accounts', label: 'accounts', actions: ['view', 'create', 'edit', 'delete', 'export'] },
  { area: 'expenses', label: 'expenses', actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'] },
  { area: 'payroll', label: 'payroll', actions: ['view', 'create', 'edit', 'approve', 'export', 'print'] },
  { area: 'leave', label: 'leave requests', actions: ['view', 'create', 'approve'] },
  { area: 'complaints', label: 'complaints', actions: ['view', 'create', 'edit', 'manage'] },
  { area: 'announcements', label: 'announcements', actions: ['view', 'create', 'edit', 'delete'] },
  { area: 'notifications', label: 'notifications', actions: ['view', 'create'] },
  { area: 'reports', label: 'reports', actions: ['view', 'export', 'print'] },
  { area: 'documents', label: 'documents', actions: ['view', 'create', 'delete', 'print'] },

  // Parents and students only. These are separate from the staff keys above on purpose: a parent who
  // held `results.view` could read the whole school through any endpoint that forgot to filter.
  { area: 'portal.profile', label: 'own or linked child profile', actions: ['view'] },
  { area: 'portal.timetable', label: 'own or linked child timetable', actions: ['view'] },
  { area: 'portal.attendance', label: 'own or linked child attendance', actions: ['view'] },
  { area: 'portal.homework', label: 'own or linked child homework', actions: ['view'] },
  { area: 'portal.diary', label: 'own or linked child diary', actions: ['view'] },
  { area: 'portal.exams', label: 'own or linked child exam schedule', actions: ['view'] },
  { area: 'portal.results', label: 'own or linked child results', actions: ['view'] },
  { area: 'portal.fees', label: 'linked child vouchers and payments', actions: ['view'] },
])

type KeysOf<T> = T extends { area: infer Area extends string; actions: ReadonlyArray<infer Action extends string> } ? `${Area}.${Action}` : never
export type SchoolPermissionKey = KeysOf<(typeof permissionAreas)[number]>

const platformPermissions = [
  ['platform.institutes.approve', 'Approve institute registrations'],
  ['platform.institutes.reject', 'Reject institute registrations'],
  ['platform.institutes.view', 'View platform institute records'],
  ['platform.institutes.edit', 'Edit platform institute records'],
  ['platform.institutes.manage', 'Activate and suspend platform institutes'],
  ['platform.plans.view', 'View subscription plans'],
  ['platform.plans.manage', 'Create and edit subscription plans'],
  ['platform.overview.view', 'View platform overview metrics'],
  ['platform.settings.manage', 'Manage platform settings'],
  ['platform.audit.view', 'View platform audit logs'],
  ['platform.subscriptions.view', 'View platform subscriptions'],
  ['platform.subscriptions.manage', 'Manage institute subscriptions'],
] as const
export type PlatformPermissionKey = (typeof platformPermissions)[number][0]
export type PermissionKey = SchoolPermissionKey | PlatformPermissionKey

export const platformPermissionKeys: PlatformPermissionKey[] = platformPermissions.map(([key]) => key)
export const schoolPermissionKeys = permissionAreas.flatMap(({ area, actions }) => actions.map((action) => `${area}.${action}`)) as SchoolPermissionKey[]

const verbs: Record<PermissionAction, string> = { view: 'View', create: 'Create', edit: 'Edit', delete: 'Delete', approve: 'Approve', export: 'Export', print: 'Print', manage: 'Manage' }

/** One row per permission, as stored in the `Permission` table. */
export const permissionCatalog: Array<{ key: PermissionKey; description: string }> = [
  ...permissionAreas.flatMap(({ area, label, actions }) => actions.map((action) => ({ key: `${area}.${action}` as SchoolPermissionKey, description: `${verbs[action]} ${label}` }))),
  ...platformPermissions.map(([key, description]) => ({ key, description })),
]

/** Keys from the first catalog that now have a standard name. The seed renames them in place, so grants survive. */
export const renamedPermissions: Array<{ from: string; to: SchoolPermissionKey }> = [
  { from: 'attendance.mark', to: 'attendance.create' },
  { from: 'fees.collect', to: 'payments.create' },
]
