import { AsyncLocalStorage } from 'node:async_hooks'

export type TenantContext = { instituteId: string; userId: string }

/** Request-scoped tenant data. Middleware must populate this from verified auth/membership. */
export const tenantContext = new AsyncLocalStorage<TenantContext>()

export function requireTenantContext(): TenantContext {
  const context = tenantContext.getStore()
  if (!context) throw new Error('Tenant context is required for this operation')
  return context
}
