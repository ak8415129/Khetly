import { apiClient } from '@lib/api-client'
import type {
  OtpSendPayload,
  OtpSendResponse,
  OtpVerifyPayload,
  AuthResponse,
  AuthTokens,
  AuthUser,
  UserRole,
} from '@khetly/types'

// Note: apiClient interceptor already unwraps { success, data } → returns data directly
// So these functions receive the inner payload without needing .data

export const authService = {
  sendOtp: (payload: OtpSendPayload & { role?: UserRole }): Promise<OtpSendResponse> => {
    return apiClient.post('/auth/otp/send', payload) as Promise<OtpSendResponse>
  },

  verifyOtp: (payload: OtpVerifyPayload): Promise<AuthResponse> => {
    return apiClient.post('/auth/otp/verify', payload) as Promise<AuthResponse>
  },

  refreshTokens: (refreshToken: string): Promise<AuthTokens> => {
    return apiClient.post('/auth/token/refresh', { refreshToken }) as Promise<AuthTokens>
  },

  logout: (): Promise<void> => {
    return apiClient.post('/auth/logout') as Promise<void>
  },

  me: (): Promise<AuthUser> => {
    return apiClient.get('/auth/me') as Promise<AuthUser>
  },
}
