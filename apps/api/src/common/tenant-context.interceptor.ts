import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common'
import { Observable } from 'rxjs'
import { requestContext } from './request-context'
import { tenantContext } from './tenant-context'
import type { AuthPrincipal } from '../modules/auth/auth.types'

/** Makes the verified caller (and their school, if any) available to services for the whole request. */
@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const { user: principal, ip } = context.switchToHttp().getRequest<{ user?: AuthPrincipal; ip?: string }>()
    if (!principal) return next.handle()
    const { userId, instituteId } = principal
    return new Observable((observer) => requestContext.run({ actorId: userId, instituteId, ipAddress: ip }, () => {
      const subscribe = () => next.handle().subscribe(observer)
      return instituteId ? tenantContext.run({ instituteId, userId }, subscribe) : subscribe()
    }))
  }
}
