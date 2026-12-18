import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common'
import { Observable } from 'rxjs'
import { tenantContext } from './tenant-context'
import type { AuthPrincipal } from '../modules/auth/auth.types'

@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const principal = context.switchToHttp().getRequest<{ user?: AuthPrincipal }>().user
    if (!principal?.instituteId) return next.handle()
    return new Observable((observer) => tenantContext.run({ instituteId: principal.instituteId!, userId: principal.userId }, () => next.handle().subscribe(observer)))
  }
}
