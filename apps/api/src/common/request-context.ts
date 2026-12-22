import { AsyncLocalStorage } from 'node:async_hooks'
import { BadRequestException } from '@nestjs/common'

export type RequestContext = { actorId: string; instituteId?: string; ipAddress?: string }

/** Who is making the current request. Populated by TenantContextInterceptor from the verified principal. */
export const requestContext = new AsyncLocalStorage<RequestContext>()

/** The caller's school. Always use this, never an institute id from the URL, query or body. */
export function currentInstituteId(): string {
  const instituteId = requestContext.getStore()?.instituteId
  if (!instituteId) throw new BadRequestException('Select a school workspace first')
  return instituteId
}
