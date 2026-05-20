import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'

import { ProtectedRoute, PublicOnlyRoute } from '@modules/auth/ProtectedRoute'
import { AppShell } from '@components/layout/AppShell'
import { PageSpinner } from '@components/common/PageSpinner'

// ─── Lazy-loaded pages ────────────────────────────────────────────────────────
// Splits each page into its own chunk — only loaded when visited

const LoginPage = lazy(() => import('@pages/auth/LoginPage'))
const OnboardingPage = lazy(() => import('@pages/onboarding/OnboardingPage'))

// Renter pages
const ExplorePage = lazy(() => import('@pages/user/ExplorePage'))
const ListingDetailPage = lazy(() => import('@pages/user/ListingDetailPage'))
const BookingsPage = lazy(() => import('@pages/user/BookingsPage'))
const RenterDashboard = lazy(() => import('@pages/dashboard/RenterDashboard'))
const ProfilePage = lazy(() => import('@pages/user/ProfilePage'))
const AiChatPage = lazy(() => import('@pages/user/AiChatPage'))

// Farmer pages
const FarmerDashboard = lazy(() => import('@pages/farmer/FarmerDashboard'))
const FarmerListingsPage = lazy(() => import('@pages/farmer/FarmerListingsPage'))
const CreateListingPage = lazy(() => import('@pages/farmer/CreateListingPage'))
const EditListingPage = lazy(() => import('@pages/farmer/EditListingPage'))
const FarmerBookingsPage = lazy(() => import('@pages/farmer/FarmerBookingsPage'))
const FarmerProfilePage = lazy(() => import('@pages/farmer/FarmerProfilePage'))
const FarmerAiPage = lazy(() => import('@pages/farmer/FarmerAiPage'))
const FarmerOnboardingPage = lazy(() => import('@pages/onboarding/FarmerOnboardingPage'))

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Routes>
        {/* ── Public only (redirect if logged in) ── */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        {/* ── Protected — all authenticated users ── */}
        <Route element={<ProtectedRoute />}>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* ── Protected — renter routes ── */}
        <Route element={<ProtectedRoute allowedRoles={['RENTER', 'ADMIN']} />}>
          <Route element={<AppShell />}>
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/listings/:id" element={<ListingDetailPage />} />
            <Route path="/my-bookings" element={<BookingsPage />} />
            <Route path="/dashboard" element={<RenterDashboard />} />
            <Route path="/ai-assistant" element={<AiChatPage />} />
          </Route>
        </Route>

        {/* ── Protected — farmer routes ── */}
        <Route element={<ProtectedRoute allowedRoles={['FARMER', 'ADMIN']} />}>
          <Route path="/farmer/onboarding" element={<FarmerOnboardingPage />} />
          <Route element={<AppShell />}>
            <Route path="/farmer/dashboard" element={<FarmerDashboard />} />
            <Route path="/farmer/listings" element={<FarmerListingsPage />} />
            <Route path="/farmer/listings/new" element={<CreateListingPage />} />
            <Route path="/farmer/listings/:id/edit" element={<EditListingPage />} />
            <Route path="/farmer/bookings" element={<FarmerBookingsPage />} />
            <Route path="/farmer/profile" element={<FarmerProfilePage />} />
            <Route path="/farmer/ai" element={<FarmerAiPage />} />
          </Route>
        </Route>

        {/* ── Redirects ── */}
        <Route path="/" element={<Navigate to="/explore" replace />} />
        <Route path="*" element={<Navigate to="/explore" replace />} />
      </Routes>
    </Suspense>
  )
}
