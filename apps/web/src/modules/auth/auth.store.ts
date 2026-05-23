import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import type { AuthUser, AuthTokens, UserRole } from '@khetly/types'

interface AuthState {
  user: AuthUser | null
  tokens: AuthTokens | null
  isAuthenticated: boolean
  isHydrated: boolean
  // OTP context — stored temporarily between send and verify
  otpPhone: string | null
  otpRole: UserRole | null

  // Actions
  setUser: (user: AuthUser, tokens: AuthTokens) => void
  setTokens: (tokens: AuthTokens) => void
  updateUser: (partial: Partial<AuthUser>) => void
  logout: () => void
  setOtpContext: (phone: string, role: UserRole) => void
  clearOtpContext: () => void
  setHydrated: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    immer((set) => ({
      user: null,
      tokens: null,
      isAuthenticated: false,
      isHydrated: false,
      otpPhone: null,
      otpRole: null,

      setUser: (user, tokens) =>
        set((state) => {
          state.user = user
          state.tokens = tokens
          state.isAuthenticated = true
        }),

      setTokens: (tokens) =>
        set((state) => {
          state.tokens = tokens
        }),

      updateUser: (partial) =>
        set((state) => {
          if (state.user) {
            Object.assign(state.user, partial)
          }
        }),

      logout: () =>
        set((state) => {
          state.user = null
          state.tokens = null
          state.isAuthenticated = false
          state.otpPhone = null
          state.otpRole = null
        }),

      setOtpContext: (phone, role) =>
        set((state) => {
          state.otpPhone = phone
          state.otpRole = role
        }),

      clearOtpContext: () =>
        set((state) => {
          state.otpPhone = null
          state.otpRole = null
        }),

      setHydrated: () =>
        set((state) => {
          state.isHydrated = true
        }),
    })),
    {
      name: 'khetly-auth',
      storage: createJSONStorage(() => localStorage),
      // Only persist user + tokens, not OTP context
      partialize: (state) => ({
        user: state.user,
        tokens: state.tokens,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated()
      },
    }
  )
)
