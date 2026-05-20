import { apiClient } from '@lib/api-client'
import type {
  AuthResponse,
  AuthTokens,
  OtpSendPayload,
  OtpSendResponse,
  OtpVerifyPayload,
  AuthUser,
} from '@khetly/types'

export const authService = {
  sendOtp: (payload: OtpSendPayload) =>
    apiClient.post<OtpSendResponse>('/auth/otp/send', payload) as Promise<OtpSendResponse>,

  verifyOtp: (payload: OtpVerifyPayload) =>
    apiClient.post<AuthResponse>('/auth/otp/verify', payload) as Promise<AuthResponse>,

  refreshTokens: (refreshToken: string) =>
    apiClient.post<AuthTokens>('/auth/token/refresh', { refreshToken }) as Promise<AuthTokens>,

  logout: () => apiClient.post('/auth/logout') as Promise<void>,

  me: () => apiClient.get<AuthUser>('/auth/me') as Promise<AuthUser>,
}
