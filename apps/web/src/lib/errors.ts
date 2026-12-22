import axios from 'axios'

/** The API's own message when it sent one, otherwise the fallback. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback
  const message: unknown = error.response?.data?.message
  if (typeof message === 'string' && error.response!.status < 500) return message
  if (Array.isArray(message) && typeof message[0] === 'string') return message[0]
  return fallback
}
