import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import type { AuthPrincipal } from '../modules/auth/auth.types'

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): AuthPrincipal => {
  return context.switchToHttp().getRequest<{ user: AuthPrincipal }>().user
})
