import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { PageSkeleton } from '@/components/PageSkeleton';

// Layouts (small, always needed — kept eager)
import { PublicLayout } from '@/layouts/PublicLayout';
import { StudentLayout } from '@/layouts/StudentLayout';
import { LibrarianLayout } from '@/layouts/LibrarianLayout';

// ── Lazy page imports ─────────────────────────────────────────────────────

// Public
const LandingPage = lazy(() => import('@/pages/public/LandingPage'));

// Auth
const LoginPage            = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage         = lazy(() => import('@/pages/auth/RegisterPage'));
const LibrarianLoginPage   = lazy(() => import('@/pages/auth/LibrarianLoginPage'));
const ForgotPasswordPage   = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const ResetPasswordPage    = lazy(() => import('@/pages/auth/ResetPasswordPage'));
const AuthCallbackPage     = lazy(() => import('@/pages/auth/AuthCallbackPage'));

// Student
const StudentDashboardPage      = lazy(() => import('@/pages/student/DashboardPage'));
const BrowsePage                = lazy(() => import('@/pages/student/BrowsePage'));
const BookDetailPage            = lazy(() => import('@/pages/student/BookDetailPage'));
const FavoritesPage             = lazy(() => import('@/pages/student/FavoritesPage'));
const HistoryPage               = lazy(() => import('@/pages/student/HistoryPage'));
const StudentNotificationsPage  = lazy(() => import('@/pages/student/NotificationsPage'));
const BadgesPage                = lazy(() => import('@/pages/student/BadgesPage'));
const StudentProfilePage        = lazy(() => import('@/pages/student/ProfilePage'));

// Librarian
const LibrarianDashboardPage      = lazy(() => import('@/pages/librarian/DashboardPage'));
const BooksPage                   = lazy(() => import('@/pages/librarian/BooksPage'));
const AddBookPage                 = lazy(() => import('@/pages/librarian/AddBookPage'));
const EditBookPage                = lazy(() => import('@/pages/librarian/EditBookPage'));
const BorrowRequestsPage          = lazy(() => import('@/pages/librarian/BorrowRequestsPage'));
const ReservationsPage            = lazy(() => import('@/pages/librarian/ReservationsPage'));
const ReturnsPage                 = lazy(() => import('@/pages/librarian/ReturnsPage'));
const StudentsPage                = lazy(() => import('@/pages/librarian/StudentsPage'));
const AnalyticsPage               = lazy(() => import('@/pages/librarian/AnalyticsPage'));
const LibrarianNotificationsPage  = lazy(() => import('@/pages/librarian/NotificationsPage'));
const LibrarianProfilePage        = lazy(() => import('@/pages/librarian/ProfilePage'));

// 404
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

// ── Router ────────────────────────────────────────────────────────────────

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          {/* ── Public routes ──────────────────────────────────────────── */}
          <Route
            path="/"
            element={
              <PublicLayout>
                <LandingPage />
              </PublicLayout>
            }
          />

          {/* Auth */}
          <Route path="/login"              element={<LoginPage />} />
          <Route path="/register"           element={<RegisterPage />} />
          <Route path="/librarian/login"    element={<LibrarianLoginPage />} />
          <Route path="/forgot-password"    element={<ForgotPasswordPage />} />
          <Route path="/reset-password"     element={<ResetPasswordPage />} />
          <Route path="/auth/callback"      element={<AuthCallbackPage />} />

          {/* ── Student routes (protected, role=student) ───────────────── */}
          <Route element={<ProtectedRoute allowedRole="student" />}>
            <Route element={<StudentLayout />}>
              <Route path="/student/dashboard"      element={<StudentDashboardPage />} />
              <Route path="/student/browse"         element={<BrowsePage />} />
              <Route path="/student/books/:id"      element={<BookDetailPage />} />
              <Route path="/student/favorites"      element={<FavoritesPage />} />
              <Route path="/student/history"        element={<HistoryPage />} />
              <Route path="/student/notifications"  element={<StudentNotificationsPage />} />
              <Route path="/student/badges"         element={<BadgesPage />} />
              <Route path="/student/profile"        element={<StudentProfilePage />} />
              {/* Convenience redirect */}
              <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
            </Route>
          </Route>

          {/* ── Librarian routes (protected, role=librarian) ───────────── */}
          <Route element={<ProtectedRoute allowedRole="librarian" />}>
            <Route element={<LibrarianLayout />}>
              <Route path="/librarian/dashboard"        element={<LibrarianDashboardPage />} />
              <Route path="/librarian/books"            element={<BooksPage />} />
              <Route path="/librarian/books/add"        element={<AddBookPage />} />
              <Route path="/librarian/books/edit/:id"   element={<EditBookPage />} />
              <Route path="/librarian/borrow-requests"  element={<BorrowRequestsPage />} />
              <Route path="/librarian/reservations"     element={<ReservationsPage />} />
              <Route path="/librarian/returns"          element={<ReturnsPage />} />
              <Route path="/librarian/students"         element={<StudentsPage />} />
              <Route path="/librarian/analytics"        element={<AnalyticsPage />} />
              <Route path="/librarian/notifications"    element={<LibrarianNotificationsPage />} />
              <Route path="/librarian/profile"          element={<LibrarianProfilePage />} />
              {/* Convenience redirect */}
              <Route path="/librarian" element={<Navigate to="/librarian/dashboard" replace />} />
            </Route>
          </Route>

          {/* ── 404 catch-all ─────────────────────────────────────────── */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
