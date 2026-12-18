import { SetMetadata } from '@nestjs/common'

export const IS_PUBLIC_KEY = 'auth:isPublic'
export const REQUIRED_PERMISSIONS_KEY = 'auth:requiredPermissions'
export const ALLOW_PENDING_INSTITUTE_KEY = 'tenant:allowPendingInstitute'

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true)
export const RequirePermissions = (...permissions: string[]) => SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions)
export const AllowPendingInstitute = () => SetMetadata(ALLOW_PENDING_INSTITUTE_KEY, true)
