import { Link, Route, Routes } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import AppShell from './components/AppShell'
import EmptyState from './components/EmptyState'
import ProtectedRoute from './auth/ProtectedRoute'
import HomePage from './pages/member/HomePage'
import MyLoansPage from './pages/member/MyLoansPage'
import MyReservationsPage from './pages/member/MyReservationsPage'
import FinesPage from './pages/member/FinesPage'
import NotificationsPage from './pages/member/NotificationsPage'
import ProfilePage from './pages/member/ProfilePage'
import BooksAdminPage from './pages/librarian/BooksAdminPage'
import MembersAdminPage from './pages/librarian/MembersAdminPage'
import AllLoansPage from './pages/librarian/AllLoansPage'
import FinesCalculatorPage from './pages/librarian/FinesCalculatorPage'
import CategoriesAdminPage from './pages/librarian/CategoriesAdminPage'
import AuthorsAdminPage from './pages/librarian/AuthorsAdminPage'
import SendNotificationPage from './pages/librarian/SendNotificationPage'
import CatalogPage from './pages/member/CatalogPage'
import AiSearchPage from './pages/member/AiSearchPage'
import RecommendationsPage from './pages/member/RecommendationsPage'
import DemandForecastPage from './pages/librarian/DemandForecastPage'
import BookDetailPage from './pages/member/BookDetailPage'
import LoginPage from './pages/public/LoginPage'
import RegisterPage from './pages/public/RegisterPage'

function NotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Page not found"
      description="The page you are looking for does not exist."
      action={
        <Link
          to="/"
          className="bg-brand-gradient inline-block rounded-xl px-4 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Back to home
        </Link>
      }
    />
  )
}

/** Every route in one place. */
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Any logged-in user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<HomePage />} />

          {/* Catalog (Phase 4) and AI search (Phase 7) */}
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/catalog/:bookId" element={<BookDetailPage />} />
          <Route path="/ai-search" element={<AiSearchPage />} />

          {/* Member pages (Phase 5, recommendations Phase 7) */}
          <Route path="/my/loans" element={<MyLoansPage />} />
          <Route path="/my/reservations" element={<MyReservationsPage />} />
          <Route path="/my/recommendations" element={<RecommendationsPage />} />
          <Route path="/fines" element={<FinesPage />} />
          <Route path="/fines/history" element={<FinesPage history />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/account/profile" element={<ProfilePage />} />
        </Route>

        {/* Librarian only (Phase 6, forecast Phase 7) */}
        <Route element={<ProtectedRoute requireRole="librarian" />}>
          <Route path="/librarian/books" element={<BooksAdminPage />} />
          <Route path="/librarian/members" element={<MembersAdminPage />} />
          <Route path="/librarian/loans" element={<AllLoansPage />} />
          <Route path="/librarian/fines-calculator" element={<FinesCalculatorPage />} />
          <Route path="/librarian/categories" element={<CategoriesAdminPage />} />
          <Route path="/librarian/authors" element={<AuthorsAdminPage />} />
          <Route path="/librarian/notify" element={<SendNotificationPage />} />
          <Route path="/librarian/forecast" element={<DemandForecastPage />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
