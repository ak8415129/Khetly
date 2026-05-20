import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import type { AuthUser, AuthTokens, UserRole } from '@khetly/types'

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuthState {
  user: AuthUser | null
  tokens: AuthTokens | null
  isAuthenticated: boolean
  isHydrated: boolean // true once zustand-persist has rehydrated from localStorage
  // Ephemeral OTP flow state — NOT persisted
  otpPhone: string | null
  otpRole: UserRole | null
}

interface AuthActions {
  setUser: (user: AuthUser, tokens: AuthTokens) => void
  setTokens: (tokens: AuthTokens) => void
  setHydrated: (v: boolean) => void
  setOtpContext: (phone: string, role: UserRole) => void
  clearOtpContext: () => void
  updateUser: (patch: Partial<AuthUser>) => void
  logout: () => void
}

type AuthStore = AuthState & AuthActions

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthStore>()(
  persist(
    immer((set) => ({
      // ── State ──
      user: null,
      tokens: null,
      isAuthenticated: false,
      isHydrated: false,
      otpPhone: null,
      otpRole: null,

      // ── Actions ──
      setUser: (user, tokens) =>
        set((s) => {
          s.user = user
          s.tokens = tokens
          s.isAuthenticated = true
        }),

      setTokens: (tokens) =>
        set((s) => {
          s.tokens = tokens
        }),

      setHydrated: (v) =>
        set((s) => {
          s.isHydrated = v
        }),

      setOtpContext: (phone, role) =>
        set((s) => {
          s.otpPhone = phone
          s.otpRole = role
        }),

      clearOtpContext: () =>
        set((s) => {
          s.otpPhone = null
          s.otpRole = null
        }),

      updateUser: (patch) =>
        set((s) => {
          if (s.user) Object.assign(s.user, patch)
        }),

      logout: () =>
        set((s) => {
          s.user = null
          s.tokens = null
          s.isAuthenticated = false
          s.otpPhone = null
          s.otpRole = null
        }),
    })),
    {
      name: 'khetly-auth',
      storage: createJSONStorage(() => localStorage),
      // Only persist auth state — not transient OTP state
      partialize: (s) => ({
        user: s.user,
        tokens: s.tokens,
        isAuthenticated: s.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true)
      },
    }
  )
)

// ─── Selectors ────────────────────────────────────────────────────────────────

export const selectUser = (s: AuthStore) => s.user
export const selectTokens = (s: AuthStore) => s.tokens
export const selectIsAuthenticated = (s: AuthStore) => s.isAuthenticated
export const selectIsHydrated = (s: AuthStore) => s.isHydrated
export const selectRole = (s: AuthStore) => s.user?.role ?? null
export const selectIsFarmer = (s: AuthStore) => s.user?.role === 'FARMER'
export const selectIsAdmin = (s: AuthStore) => s.user?.role === 'ADMIN'
export const selectOtpPhone = (s: AuthStore) => s.otpPhone
export const selectOtpRole = (s: AuthStore) => s.otpRole
