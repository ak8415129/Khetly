import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'

const BASE_URL = `${import.meta.env['VITE_API_URL'] ?? 'http://localhost:4000'}/v1`

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

// ─── Request — attach Bearer token ───────────────────────────────────────────
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { useAuthStore } = require('@modules/auth/auth.store')
    const tokens = useAuthStore.getState().tokens
    if (tokens?.accessToken) {
      config.headers['Authorization'] = `Bearer ${tokens.accessToken}`
    }
  } catch { /* store not ready yet */ }
  return config
})

// ─── Response — unwrap { success, data } envelope + auto-refresh 401 ─────────
let isRefreshing = false
let waitingQueue: Array<(token: string) => void> = []

function drainQueue(token: string) {
  waitingQueue.forEach((cb) => cb(token))
  waitingQueue = []
}

apiClient.interceptors.response.use(
  // API returns { success: true, data: <payload> }
  // Unwrap so callers receive <payload> directly
  (res) => {
    const body = res.data
    if (body && typeof body === 'object' && 'success' in body && 'data' in body) {
      return body.data
    }
    return body
  },

  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(normaliseError(error))
    }

    let store: {
      tokens: { accessToken: string; refreshToken: string } | null
      setTokens: (t: unknown) => void
      logout: () => void
    } | null = null

    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { useAuthStore } = require('@modules/auth/auth.store')
      store = useAuthStore.getState()
    } catch { /* ignore */ }

    if (!store?.tokens?.refreshToken) {
      store?.logout()
      return Promise.reject(new Error('Session expired. Please log in again.'))
    }

    if (isRefreshing) {
      return new Promise((resolve) => {
        waitingQueue.push((token) => {
          original.headers['Authorization'] = `Bearer ${token}`
          resolve(apiClient(original))
        })
      })
    }

    original._retry = true
    isRefreshing = true

    try {
      const res = await axios.post(`${BASE_URL}/auth/token/refresh`, {
        refreshToken: store.tokens!.refreshToken,
      })
      // handle both wrapped and unwrapped
      const newTokens = res.data?.data ?? res.data
      store.setTokens(newTokens)
      drainQueue(newTokens.accessToken)
      original.headers['Authorization'] = `Bearer ${newTokens.accessToken}`
      return apiClient(original)
    } catch {
      store.logout()
      return Promise.reject(new Error('Session expired. Please log in again.'))
    } finally {
      isRefreshing = false
    }
  }
)

function normaliseError(error: AxiosError): Error & { code?: string; status?: number } {
  const data = error.response?.data as Record<string, unknown> | undefined
  const message =
    typeof data?.['error'] === 'string' ? data['error'] : (error.message ?? 'Network error')
  const out = new Error(message) as Error & { code?: string; status?: number }
  out.code = typeof data?.['code'] === 'string' ? data['code'] : 'UNKNOWN'
  out.status = error.response?.status
  return out
}
