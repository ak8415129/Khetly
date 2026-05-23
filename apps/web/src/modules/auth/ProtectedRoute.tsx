import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from './auth.store'
import { PageSpinner } from '@components/common/PageSpinner'
import type { UserRole } from '@khetly/types'

interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
  redirectTo?: string
}

export function ProtectedRoute({ allowedRoles, redirectTo = '/login' }: ProtectedRouteProps) {
  const location = useLocation()
  const { isAuthenticated, isHydrated, user } = useAuthStore((s) => ({
    isAuthenticated: s.isAuthenticated,
    isHydrated: s.isHydrated,
    user: s.user,
  }))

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
