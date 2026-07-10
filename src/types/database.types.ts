/**
 * database.types.ts
 * TypeScript interfaces matching every Supabase table schema exactly.
 * Generated for LibraHub Phase 2.
 */

// ─── profiles ─────────────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: 'student' | 'librarian';
  department: string | null;
  academic_year: string | null;
  phone_number: string | null;
  profile_image: string | null;
  created_at: string;
  updated_at: string;
}

// ─── books ────────────────────────────────────────────────────────────────────

export type BookCategory =
  | 'Programming'
  | 'Fiction'
  | 'Self Help'
  | 'Finance'
  | 'Engineering'
  | 'History'
  | 'Science'
  | 'Design';

export interface Book {
  id: string;
  title: string;
  author: string;
  publisher: string | null;
  isbn: string | null;
  category: BookCategory | string;
  language: string;
  pages: number | null;
  description: string | null;
  summary: string | null;
  cover_image: string | null;
  total_copies: number;
  available_copies: number;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

// ─── borrow_requests ──────────────────────────────────────────────────────────

export type BorrowRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface BorrowRequest {
  id: string;
  student_id: string;
  book_id: string;
  status: BorrowRequestStatus;
  request_date: string;
  decision_date: string | null;
  librarian_id: string | null;
  created_at: string;
}

// Joined variant used in UI
export interface BorrowRequestWithDetails extends BorrowRequest {
  student?: Profile;
  book?: Book;
  librarian?: Profile;
}

// ─── borrow_transactions ──────────────────────────────────────────────────────

export type BorrowTransactionStatus =
  | 'active'
  | 'renewal_requested'
  | 'return_requested'
  | 'returned'
  | 'overdue';

export interface BorrowTransaction {
  id: string;
  student_id: string;
  book_id: string;
  request_id: string | null;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: BorrowTransactionStatus;
  renewed: boolean;
  /** Late fine in ₹ (₹5 per overdue day). 0 when returned on time. */
  fine_amount: number;
  /** True once the student has paid the fine. */
  fine_paid: boolean;
  created_at: string;
}

export interface BorrowTransactionWithDetails extends BorrowTransaction {
  student?: Profile;
  book?: Book;
}

// ─── reservations ─────────────────────────────────────────────────────────────

export type ReservationStatus =
  | 'waiting'
  | 'available'
  | 'borrowed'
  | 'cancelled'
  | 'expired';

export interface Reservation {
  id: string;
  student_id: string;
  book_id: string;
  queue_position: number;
  status: ReservationStatus;
  notified_at: string | null;
  expires_at: string | null;
  reservation_date: string;
  created_at: string;
}

export interface ReservationWithDetails extends Reservation {
  student?: Profile;
  book?: Book;
}

// ─── renewal_requests ─────────────────────────────────────────────────────────

export type RenewalRequestStatus = 'pending' | 'approved' | 'rejected';

export interface RenewalRequest {
  id: string;
  student_id: string;
  book_id: string;
  transaction_id: string;
  current_due_date: string;
  new_due_date: string;
  status: RenewalRequestStatus;
  request_date: string;
  decision_date: string | null;
  librarian_id: string | null;
}

export interface RenewalRequestWithDetails extends RenewalRequest {
  student?: Profile;
  book?: Book;
  transaction?: BorrowTransaction;
}

// ─── favorites ────────────────────────────────────────────────────────────────

export interface Favorite {
  id: string;
  student_id: string;
  book_id: string;
  created_at: string;
}

export interface FavoriteWithBook extends Favorite {
  book?: Book;
}

// ─── book_views ───────────────────────────────────────────────────────────────

export interface BookView {
  id: string;
  student_id: string;
  book_id: string;
  viewed_at: string;
}

// ─── book_likes ───────────────────────────────────────────────────────────────

export interface BookLike {
  id: string;
  student_id: string;
  book_id: string;
  created_at: string;
}

// ─── book_reviews ─────────────────────────────────────────────────────────────

export interface BookReview {
  id: string;
  student_id: string;
  book_id: string;
  rating: 1 | 2 | 3 | 4 | 5;
  review_text: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookReviewWithStudent extends BookReview {
  student?: Profile;
}

// ─── notifications ────────────────────────────────────────────────────────────

export type NotificationType =
  | 'borrow_approved'
  | 'borrow_rejected'
  | 'renewal_approved'
  | 'renewal_rejected'
  | 'return_confirmed'
  | 'reservation_available'
  | 'reservation_confirmed'
  | 'reservation_expired'
  | 'queue_updated'
  | 'due_reminder_3'
  | 'due_reminder_1'
  | 'due_reminder_0'
  | 'overdue'
  | 'badge_earned'
  | string; // allow future types

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  description: string;
  type: NotificationType;
  is_read: boolean;
  created_at: string;
}

// ─── reading_history ──────────────────────────────────────────────────────────

export interface ReadingHistory {
  id: string;
  student_id: string;
  book_id: string;
  transaction_id: string | null;
  borrow_date: string | null;
  return_date: string | null;
  rating_given: 1 | 2 | 3 | 4 | 5 | null;
  review_given: boolean;
  created_at: string;
}

export interface ReadingHistoryWithBook extends ReadingHistory {
  book?: Book;
}

// ─── badges ───────────────────────────────────────────────────────────────────

export type BadgeType =
  | 'first_borrow'
  | 'five_books'
  | 'ten_books'
  | 'twenty_five_books'
  | 'first_review'
  | 'ten_likes'
  | 'five_categories';

export interface Badge {
  id: string;
  student_id: string;
  badge_type: BadgeType;
  earned_at: string;
}

// ─── Helper / RPC return types ────────────────────────────────────────────────

export type BorrowEligibilityResult =
  | 'eligible'
  | 'unavailable'
  | 'max_borrows'
  | 'has_overdue'
  | 'has_unpaid_fines'
  | 'duplicate_request'
  | 'already_holding'
  | 'book_not_found';

// ─── Dashboard stat shapes ────────────────────────────────────────────────────

export interface StudentDashboardStats {
  activeBorrows: number;
  pendingRequests: number;
  activeReservations: number;
  favorites: number;
  completedBorrows: number;
}

export interface LibrarianDashboardStats {
  totalBooks: number;
  availableBooks: number;
  borrowedBooks: number;
  pendingRequests: number;
  activeReservations: number;
  totalStudents: number;
}
