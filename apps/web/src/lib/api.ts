import axios from 'axios'
import { z } from 'zod'

export const apiClient = axios.create({ baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api', timeout: 10_000, withCredentials: true })

let accessToken: string | null = null
let refreshRequest: Promise<string | null> | null = null
export function setAccessToken(token: string | null) { accessToken = token }

apiClient.interceptors.request.use((request) => {
  if (accessToken) request.headers.Authorization = `Bearer ${accessToken}`
  return request
})

apiClient.interceptors.response.use((response) => response, async (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) throw error
  const request = error.config
  if (request.url?.includes('/auth/')) throw error
  if (!refreshRequest) {
    refreshRequest = axios.post(`${apiClient.defaults.baseURL}/auth/refresh`, {}, { withCredentials: true })
      .then(({ data }) => { accessToken = data.accessToken as string; return accessToken })
      .catch(() => { accessToken = null; return null })
      .finally(() => { refreshRequest = null })
  }
  const token = await refreshRequest
  if (!token) throw error
  request.headers.Authorization = `Bearer ${token}`
  return apiClient(request)
})

const healthSchema = z.object({ status: z.literal('ok'), timestamp: z.string().datetime(), service: z.literal('school-api') })
export async function getApiHealth() {
  const response = await apiClient.get<unknown>('/health')
  return healthSchema.parse(response.data)
}
