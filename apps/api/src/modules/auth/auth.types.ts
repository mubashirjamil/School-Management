export type AuthPrincipal = {
  userId: string
  email: string
  fullName: string
  isPlatformAdmin: boolean
  instituteId?: string
  instituteSlug?: string
  instituteStatus?: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED'
  membershipId?: string
  roles: string[]
}

export type AccessTokenClaims = {
  sub: string
  sid: string
  instituteId?: string
  membershipId?: string
  isPlatformAdmin: boolean
  tokenType: 'access'
}
