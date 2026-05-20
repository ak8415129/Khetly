import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from './auth.store'
import { PageSpinner } from '@components/common/PageSpinner'
import type { UserRole } from '@khetly/types'

interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
  redirectTo?: string
}

/**
 * Blocks unauthenticated users. Optionally restricts to specific roles.
 * Waits for localStorage hydration before deciding to avoid flash-redirects.
 */
export function ProtectedRoute({ allowedRoles, redirectTo = '/login' }: ProtectedRouteProps) {
  const location = useLocation()
  const { isAuthenticated, isHydrated, user } = useAuthStore((s) => ({
    isAuthenticated: s.isAuthenticated,
    isHydrated: s.isHydrated,
    user: s.user,
  }))

  // Still rehydrating from localStorage — don't redirect yet
  if (!isHydrated) return <PageSpinner />

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    const home = user.role === 'FARMER' ? '/farmer/dashboard' : '/explore'
    return <Navigate to={home} replace />
  }

  return <Outlet />
}

/**
 * Redirects already-authenticated users away from login/register pages.
 */
export function PublicOnlyRoute({ redirectTo }: { redirectTo?: string }) {
  const { isAuthenticated, isHydrated, user } = useAuthStore((s) => ({
    isAuthenticated: s.isAuthenticated,
    isHydrated: s.isHydrated,
    user: s.user,
  }))

  if (!isHydrated) return <PageSpinner />

  if (isAuthenticated && user) {
    const dest = redirectTo ?? (user.role === 'FARMER' ? '/farmer/dashboard' : '/explore')
    return <Navigate to={dest} replace />
  }

  return <Outlet />
}
