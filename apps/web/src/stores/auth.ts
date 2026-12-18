import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { apiClient, setAccessToken } from '@/lib/api'

export type SignedInUser = {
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

type SessionResponse = { accessToken: string; user: SignedInUser }

export const useAuthStore = defineStore('auth', () => {
  const user = ref<SignedInUser | null>(null)
  const accessToken = ref<string | null>(null)
  const ready = ref(false)
  const authenticated = computed(() => Boolean(user.value && accessToken.value))

  function acceptSession(session: SessionResponse) {
    user.value = session.user
    accessToken.value = session.accessToken
    setAccessToken(session.accessToken)
    ready.value = true
  }

  async function restoreSession() {
    if (ready.value) return
    try {
      const { data } = await apiClient.post<SessionResponse>('/auth/refresh')
      acceptSession(data)
    } catch {
      user.value = null
      accessToken.value = null
      setAccessToken(null)
      ready.value = true
    }
  }

  async function login(email: string, password: string, instituteSlug?: string) {
    const { data } = await apiClient.post<SessionResponse>('/auth/login', { email, password, instituteSlug })
    acceptSession(data)
  }

  async function logout() {
    try { await apiClient.post('/auth/logout') }
    finally {
      user.value = null
      accessToken.value = null
      setAccessToken(null)
      ready.value = true
    }
  }

  return { user, accessToken, ready, authenticated, restoreSession, login, logout }
})
