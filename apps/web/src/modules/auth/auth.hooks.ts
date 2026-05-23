import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { authService } from './auth.service'
import { useAuthStore } from './auth.store'
import type { UserRole } from '@khetly/types'

export const authKeys = {
  me: ['auth', 'me'] as const,
}

// ─── Send OTP ─────────────────────────────────────────────────────────────────
export function useSendOtp() {
  const setOtpContext = useAuthStore((s) => s.setOtpContext)

  return useMutation({
    mutationFn: async (payload: { phone: string; role: UserRole }) => {
      setOtpContext(payload.phone, payload.role)
      return authService.sendOtp({ phone: payload.phone, role: payload.role })
    },
    onSuccess: (data) => {
      toast.success(`OTP sent to ${data.maskedPhone}`)
      if (import.meta.env.DEV && data.devOtp) {
        toast(`🔑 Dev OTP: ${data.devOtp}`, { duration: 15000, icon: '🛠️' })
      }
    },
    onError: (err: Error) => {
      toast.error(err.message ?? 'Could not send OTP. Try again.')
    },
  })
}

// ─── Verify OTP ───────────────────────────────────────────────────────────────
export function useVerifyOtp() {
  const setUser = useAuthStore((s) => s.setUser)
  const clearOtpContext = useAuthStore((s) => s.clearOtpContext)
  const otpRole = useAuthStore((s) => s.otpRole)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: { phone: string; otp: string }) =>
      authService.verifyOtp({
        phone: payload.phone,
        otp: payload.otp,
        role: otpRole ?? 'RENTER',
      }),

    onSuccess: (response) => {
      // apiClient unwraps { success, data } → response IS { user, tokens, isNewUser }
      const user = response?.user ?? response
      const tokens = response?.tokens
      const isNewUser = response?.isNewUser ?? false

      if (!user || !user.phone) {
        toast.error('Login failed — unexpected response. Please try again.')
        return
      }

      setUser(user, tokens)
      clearOtpContext()
      queryClient.setQueryData(authKeys.me, user)

      toast.success(`Welcome${user.name ? `, ${user.name}` : ''}! 🌾`)

      // Route based on role and new user status
      if (isNewUser && user.role === 'FARMER') {
        navigate('/farmer/onboarding', { replace: true })
      } else if (isNewUser) {
        navigate('/onboarding', { replace: true })
      } else if (user.role === 'FARMER') {
        navigate('/farmer/dashboard', { replace: true })
      } else {
        navigate('/explore', { replace: true })
      }
    },

    onError: (err: Error) => {
      toast.error(err.message ?? 'Invalid OTP. Please try again.')
    },
  })
}

// ─── Logout ───────────────────────────────────────────────────────────────────
export function useLogout() {
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      logout()
      queryClient.clear()
      navigate('/login', { replace: true })
      toast.success('Logged out successfully')
    },
  })
}

// ─── Current user ─────────────────────────────────────────────────────────────
export function useMe() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: authKeys.me,
    queryFn: () => authService.me(),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  })
}

// ─── OTP Countdown ───────────────────────────────────────────────────────────
export function useOtpCountdown(initialSeconds = 30) {
  const [seconds, setSeconds] = useState(initialSeconds)

  useEffect(() => {
    if (seconds <= 0) return
    const timer = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) { clearInterval(timer); return 0 }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [seconds])

  const reset = () => setSeconds(initialSeconds)
  return { seconds, canResend: seconds === 0, reset }
}
