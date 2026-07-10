import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Clock, Bookmark, Heart, CheckCircle, X, RotateCcw, ArrowLeft, IndianRupee, AlertTriangle, Timer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useCountUp } from '@/hooks/useCountUp';
import { cancelBorrowRequest } from '@/services/borrowService';
import { submitReturnRequest } from '@/services/returnService';
import { formatDate, daysUntil } from '@/lib/dateUtils';
import { StatCardSkeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

// ─── Data fetchers ─────────────────────────────────────────────────────────

async function fetchStudentStats(userId: string) {
  const [active, pending, reserved, favorites, completed] = await Promise.all([
    supabase
      .from('borrow_transactions')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', userId)
      .in('status', ['active', 'renewal_requested', 'overdue']), // excludes return_requested
    supabase
      .from('borrow_requests')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', userId)
      .eq('status', 'pending'),
    supabase
      .from('reservations')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', userId)
      .in('status', ['waiting', 'available']),
    supabase
      .from('favorites')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', userId),
    supabase
      .from('borrow_transactions')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', userId)
      .eq('status', 'returned'),
  ]);
  return {
    active: active.count ?? 0,
    pending: pending.count ?? 0,
    reserved: reserved.count ?? 0,
    favorites: favorites.count ?? 0,
    completed: completed.count ?? 0,
  };
}

async function fetchUpcomingReturns(userId: string) {
  const { data } = await supabase
    .from('borrow_transactions')
    .select('*, book:books(id, title, cover_image, author)')
    .eq('student_id', userId)
    .in('status', ['active', 'overdue', 'renewal_requested', 'return_requested'])
    .order('due_date', { ascending: true })
    .limit(5);
  return data ?? [];
}

async function fetchAvailableReservations(userId: string) {
  const { data } = await supabase
    .from('reservations')
    .select('*, book:books(id, title, cover_image, author)')
    .eq('student_id', userId)
    .eq('status', 'available')
    .order('expires_at', { ascending: true });
  return data ?? [];
}

async function fetchUnpaidFines(userId: string): Promise<number> {
  const { data } = await supabase
    .from('borrow_transactions')
    .select('fine_amount')
    .eq('student_id', userId)
    .eq('fine_paid', false)
    .gt('fine_amount', 0)
    .eq('status', 'returned');
  return (data ?? []).reduce((sum, row) => sum + Number(row.fine_amount), 0);
}

interface RecommendationResult {
  books: any[];
  topCategories: string[];
}

async function fetchRecommendations(userId: string): Promise<RecommendationResult | []> {
  // Get top 3 categories from reading history
  const { data: history } = await supabase
    .from('reading_history')
    .select('book:books(category)')
    .eq('student_id', userId)
    .limit(50);

  if (!history?.length) return [];

  // Count category frequency
  const catCount: Record<string, number> = {};
  for (const h of history) {
    const cat = (h.book as any)?.category;
    if (cat) catCount[cat] = (catCount[cat] ?? 0) + 1;
  }
  const topCategories = Object.entries(catCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([cat]) => cat);

  if (!topCategories.length) return [];

  // Get IDs of books already read
  const { data: readBooks } = await supabase
    .from('reading_history')
    .select('book_id')
    .eq('student_id', userId);
  const readIds = (readBooks ?? []).map(r => r.book_id);

  // Fetch books in those categories not yet read
  let query = supabase
    .from('books')
    .select('*')
    .in('category', topCategories)
    .gt('available_copies', 0)
    .order('created_at', { ascending: false })
    .limit(8);

  if (readIds.length > 0) {
    query = query.not('id', 'in', `(${readIds.join(',')})`);
  }

  const { data: books } = await query;
  return { books: books ?? [], topCategories };
}

async function fetchPendingRequests(userId: string) {
  const { data } = await supabase
    .from('borrow_requests')
    .select('*, book:books(id, title, cover_image, author)')
    .eq('student_id', userId)
    .eq('status', 'pending')
    .order('request_date', { ascending: false })
    .limit(5);
  return data ?? [];
}

async function fetchRecentlyViewed(userId: string) {
  const { data } = await supabase
    .from('book_views')
    .select('book_id, viewed_at, book:books(id, title, author, cover_image)')
    .eq('student_id', userId)
    .order('viewed_at', { ascending: false })
    .limit(16);
  const seen = new Set<string>();
  return (data ?? [])
    .filter(v => {
      if (seen.has(v.book_id)) return false;
      seen.add(v.book_id);
      return true;
    })
    .slice(0, 8);
}

// ─── Stat card ─────────────────────────────────────────────────────────────

function StatCard({
  icon,
  value,
  label,
  color,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  color: string;
}) {
  const displayed = useCountUp(value, 600, true);
  return (
    <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          {icon}
        </div>
      </div>
      <p className="font-display font-bold text-3xl text-neutral-900 dark:text-slate-100 mb-1">
        {displayed}
      </p>
      <p className="text-body-sm text-neutral-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

// ─── Due date badge helper ──────────────────────────────────────────────────

function getDueBadge(dueDate: string, status: string) {
  if (status === 'overdue')
    return { label: 'Overdue', variant: 'danger' as const, pulse: true };
  if (status === 'return_requested')
    return { label: 'Return Pending', variant: 'info' as const, pulse: false };
  const days = daysUntil(dueDate);
  if (days <= 0) return { label: 'Due Today', variant: 'danger' as const, pulse: false };
  if (days === 1) return { label: 'Due Tomorrow', variant: 'warning' as const, pulse: false };
  if (days <= 3)
    return { label: `Due in ${days} days`, variant: 'warning' as const, pulse: false };
  return { label: `Due in ${days} days`, variant: 'success' as const, pulse: false };
}

// ─── Countdown timer for reservation deadline ──────────────────────────────

function ReservationCountdown({ expiresAt }: { expiresAt: string }) {
  const [timeLeft, setTimeLeft] = useState('');
  const [urgent, setUrgent] = useState(false);

  useEffect(() => {
    function compute() {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft('Expired'); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setUrgent(h < 6);
      setTimeLeft(`${h}h ${m}m ${s}s`);
    }
    compute();
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  return (
    <span className={`text-caption font-semibold flex items-center gap-1 ${urgent ? 'text-danger-600 dark:text-red-400 animate-pulse' : 'text-amber-600 dark:text-amber-400'}`}>
      <Timer size={11} />
      {timeLeft} left
    </span>
  );
}

// ─── Confirm Return Dialog ──────────────────────────────────────────────────

function ReturnConfirmModal({
  isOpen,
  onClose,
  transaction,
  onConfirm,
  loading,
}: {
  isOpen: boolean;
  onClose: () => void;
  transaction: { id: string; book?: { title?: string } | null } | null;
  onConfirm: () => void;
  loading: boolean;
}) {
  if (!transaction) return null;
  return (
    <Modal open={isOpen} onClose={onClose} title="Submit Return Request">
      <div className="space-y-4">
        <p className="text-body-md text-neutral-700 dark:text-slate-200">
          Confirm that you wish to return{' '}
          <strong>"{transaction.book?.title ?? 'this book'}"</strong>?
        </p>
        <p className="text-body-sm text-neutral-500 dark:text-slate-400">
          Please bring the physical book to the library. The librarian will confirm receipt.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} className="flex-1" disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onConfirm} className="flex-1" disabled={loading}>
            {loading ? (
              <>
                <Spinner size="sm" /> Submitting…
              </>
            ) : (
              <>
                <ArrowLeft size={16} /> Confirm Return
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────

export default function StudentDashboardPage() {
  const { user, profile } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();
  const queryClient = useQueryClient();

  const [returnTarget, setReturnTarget] = useState<any | null>(null);
  const [returnModalOpen, setReturnModalOpen] = useState(false);

  // ── Overdue auto-detection: on every load, flip active past-due transactions to overdue
  useEffect(() => {
    if (!user) return;
    supabase
      .from('borrow_transactions')
      .update({ status: 'overdue' })
      .eq('student_id', user.id)
      .eq('status', 'active')
      .lt('due_date', new Date().toISOString())
      .then(({ error }) => {
        if (!error) {
          queryClient.invalidateQueries({ queryKey: ['upcoming-returns', user.id] });
          queryClient.invalidateQueries({ queryKey: ['student-stats'] });
        }
      });
  }, [user?.id]);

  // ── Queries
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['student-stats'],
    queryFn: () => fetchStudentStats(user!.id),
    enabled: !!user,
    staleTime: 0,
  });

  const { data: returns, isLoading: returnsLoading } = useQuery({
    queryKey: ['upcoming-returns', user?.id],
    queryFn: () => fetchUpcomingReturns(user!.id),
    enabled: !!user,
  });

  const { data: pendingRequests, isLoading: pendingLoading } = useQuery({
    queryKey: ['pending-requests', user?.id],
    queryFn: () => fetchPendingRequests(user!.id),
    enabled: !!user,
  });

  const { data: recentlyViewed, isLoading: viewedLoading } = useQuery({
    queryKey: ['recently-viewed', user?.id],
    queryFn: () => fetchRecentlyViewed(user!.id),
    enabled: !!user,
  });

  const { data: unpaidFines = 0 } = useQuery({
    queryKey: ['unpaid-fines', user?.id],
    queryFn: () => fetchUnpaidFines(user!.id),
    enabled: !!user,
    staleTime: 0,
  });

  const { data: availableReservations = [] } = useQuery({
    queryKey: ['available-reservations', user?.id],
    queryFn: () => fetchAvailableReservations(user!.id),
    enabled: !!user,
    staleTime: 0,
    refetchInterval: 30000,
  });

  const { data: recommendations } = useQuery({
    queryKey: ['recommendations', user?.id],
    queryFn: () => fetchRecommendations(user!.id),
    enabled: !!user,
    staleTime: 300_000, // 5 min cache
  });

  // ── Cancel borrow request
  const cancelMutation = useMutation({
    mutationFn: (requestId: string) => cancelBorrowRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-requests', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['student-stats'] });
      toastSuccess('Request cancelled.');
    },
    onError: (err: Error) => toastError(err.message),
  });

  // ── Submit return request
  const returnMutation = useMutation({
    mutationFn: () =>
      submitReturnRequest(returnTarget!.id, returnTarget?.book?.title ?? 'Book'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['upcoming-returns', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['student-stats'] });
      toastSuccess('Return request submitted. Please bring the book to the library.');
      setReturnModalOpen(false);
      setReturnTarget(null);
    },
    onError: (err: Error) => toastError(err.message),
  });

  const STAT_CARDS = [
    {
      key: 'active',
      label: 'Borrowed Books',
      icon: <BookOpen size={20} className="text-primary-600" />,
      color: 'bg-primary-50 dark:bg-slate-700',
    },
    {
      key: 'pending',
      label: 'Pending Requests',
      icon: <Clock size={20} className="text-amber-600" />,
      color: 'bg-amber-50 dark:bg-slate-700',
    },
    {
      key: 'reserved',
      label: 'Reserved Books',
      icon: <Bookmark size={20} className="text-violet-600" />,
      color: 'bg-violet-50 dark:bg-slate-700',
    },
    {
      key: 'favorites',
      label: 'Favorites',
      icon: <Heart size={20} className="text-rose-600" />,
      color: 'bg-rose-50 dark:bg-slate-700',
    },
    {
      key: 'completed',
      label: 'Completed Reads',
      icon: <CheckCircle size={20} className="text-green-600" />,
      color: 'bg-green-50 dark:bg-slate-700',
    },
  ];

  return (
    <div className="page-enter">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
          Welcome back, {profile?.full_name?.split(' ')[0] ?? 'Student'} 👋
        </h1>
        <p className="text-body-md text-neutral-500 dark:text-slate-400 mt-1">
          Here's an overview of your library activity.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
        {statsLoading
          ? Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)
          : STAT_CARDS.map(card => (
              <StatCard
                key={card.key}
                icon={card.icon}
                value={stats?.[card.key as keyof typeof stats] ?? 0}
                label={card.label}
                color={card.color}
              />
            ))}
      </div>

      {/* ── Ready to Borrow alert (available reservations with countdown) ── */}
      {availableReservations.length > 0 && (
        <div className="mb-6 rounded-xl border border-violet-200 dark:border-violet-700 bg-violet-50 dark:bg-violet-900/20 overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3 border-b border-violet-200 dark:border-violet-700 bg-violet-100/60 dark:bg-violet-900/30">
            <Bookmark size={15} className="text-violet-600 dark:text-violet-400 fill-violet-500 shrink-0" />
            <p className="text-body-sm font-semibold text-violet-700 dark:text-violet-300">
              {availableReservations.length === 1
                ? '1 reserved book is ready to borrow!'
                : `${availableReservations.length} reserved books are ready to borrow!`}
            </p>
          </div>
          <div className="divide-y divide-violet-100 dark:divide-violet-800/50">
            {availableReservations.map((res: any) => (
              <div key={res.id} className="flex items-center gap-3 px-5 py-3">
                {/* Cover */}
                <div className="w-9 h-12 rounded bg-violet-100 dark:bg-slate-700 overflow-hidden shrink-0">
                  {res.book?.cover_image ? (
                    <img src={res.book.cover_image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen size={12} className="text-violet-300" />
                    </div>
                  )}
                </div>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-body-sm font-medium text-neutral-900 dark:text-slate-100 truncate">
                    {res.book?.title}
                  </p>
                  <p className="text-caption text-neutral-500 dark:text-slate-400 truncate">
                    {res.book?.author}
                  </p>
                  {res.expires_at && <ReservationCountdown expiresAt={res.expires_at} />}
                </div>
                {/* Action */}
                <Link
                  to={`/student/books/${res.book?.id}`}
                  className="shrink-0 h-8 px-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-body-sm font-medium flex items-center gap-1.5 transition-colors"
                >
                  <BookOpen size={13} />
                  Borrow Now
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main widgets row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* ── Upcoming Returns ── */}
        <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100">
              Upcoming Returns
            </h2>
            <Link
              to="/student/history"
              className="text-body-sm text-primary-600 dark:text-primary-400 hover:underline"
            >
              View All
            </Link>
          </div>

          {/* Unpaid fines banner */}
          {unpaidFines > 0 && (
            <div className="flex items-center gap-2.5 p-3 mb-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700">
              <IndianRupee size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-body-sm font-semibold text-amber-700 dark:text-amber-300">
                  Unpaid Fine: ₹{unpaidFines}
                </p>
                <p className="text-caption text-amber-600 dark:text-amber-400">
                  Clear this fine before borrowing new books.
                </p>
              </div>
              <AlertTriangle size={14} className="text-amber-500 shrink-0" />
            </div>
          )}

          {returnsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3 rounded-lg bg-neutral-50 dark:bg-slate-800"
                >
                  <div className="w-10 h-14 bg-neutral-200 dark:bg-slate-700 rounded animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-neutral-200 dark:bg-slate-700 rounded animate-pulse" />
                    <div className="h-3 w-24 bg-neutral-200 dark:bg-slate-700 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : returns?.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle size={36} className="text-success-500 mx-auto mb-3" />
              <p className="text-body-md text-neutral-500 dark:text-slate-400">
                No active borrowings
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {returns?.map((tx: any) => {
                const due = getDueBadge(tx.due_date, tx.status);
                const canReturn =
                  tx.status === 'active' ||
                  tx.status === 'overdue' ||
                  tx.status === 'renewal_requested';
                // Calculate accruing fine for overdue books not yet returned
                const daysLate = tx.status === 'overdue' ? Math.abs(daysUntil(tx.due_date)) : 0;
                const accruingFine = daysLate * 5;
                return (
                  <div
                    key={tx.id}
                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                      tx.status === 'overdue'
                        ? 'bg-red-50/50 dark:bg-red-900/10 hover:bg-red-50 dark:hover:bg-red-900/20'
                        : tx.status === 'return_requested'
                          ? 'bg-blue-50/50 dark:bg-blue-900/10'
                          : 'hover:bg-neutral-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    {/* Cover */}
                    <div className="w-10 h-14 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden shrink-0">
                      {tx.book?.cover_image && (
                        <img
                          src={tx.book.cover_image}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-body-sm font-medium text-neutral-900 dark:text-slate-100 truncate">
                        {tx.book?.title}
                      </p>
                      <p className="text-caption text-neutral-400 dark:text-slate-500 mt-0.5">
                        Due {formatDate(tx.due_date)}
                      </p>
                      {/* Accruing fine indicator */}
                      {accruingFine > 0 && (
                        <p className="text-caption font-medium text-amber-600 dark:text-amber-400 flex items-center gap-0.5 mt-0.5">
                          <IndianRupee size={10} />
                          {accruingFine} fine accrued ({daysLate}d × ₹5)
                        </p>
                      )}
                      {/* Return in progress indicator */}
                      {tx.status === 'return_requested' && (
                        <p className="text-caption font-medium text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-0.5">
                          <Clock size={10} className="animate-pulse" />
                          Waiting for librarian to confirm return
                        </p>
                      )}
                    </div>
                    {/* Badge */}
                    <Badge
                      variant={due.variant}
                      className={due.pulse ? 'animate-pulse' : ''}
                    >
                      {due.label}
                    </Badge>
                    {/* Return button — hidden when return already requested */}
                    {canReturn && (
                      <button
                        onClick={() => {
                          setReturnTarget(tx);
                          setReturnModalOpen(true);
                        }}
                        title="Submit return request"
                        className="ml-1 h-8 w-8 rounded-lg flex items-center justify-center border border-neutral-200 dark:border-slate-600 text-neutral-400 hover:text-primary-600 hover:border-primary-400 dark:hover:text-primary-400 transition-colors shrink-0"
                      >
                        <RotateCcw size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Pending Requests ── */}
        <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100">
              Pending Requests
            </h2>
            <Link
              to="/student/browse"
              className="text-body-sm text-primary-600 dark:text-primary-400 hover:underline"
            >
              Browse More
            </Link>
          </div>

          {pendingLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3 rounded-lg bg-neutral-50 dark:bg-slate-800"
                >
                  <div className="w-10 h-14 bg-neutral-200 dark:bg-slate-700 rounded animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-neutral-200 dark:bg-slate-700 rounded animate-pulse" />
                    <div className="h-3 w-32 bg-neutral-200 dark:bg-slate-700 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : pendingRequests?.length === 0 ? (
            <div className="text-center py-8">
              <Clock size={36} className="text-neutral-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-body-md text-neutral-500 dark:text-slate-400">
                No pending requests
              </p>
              <Link
                to="/student/browse"
                className="text-primary-600 dark:text-primary-400 text-body-sm hover:underline mt-2 block"
              >
                Browse books →
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {pendingRequests?.map((req: any) => (
                <div
                  key={req.id}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-neutral-50 dark:hover:bg-slate-700/50 transition-colors"
                >
                  {/* Cover */}
                  <div className="w-10 h-14 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden shrink-0">
                    {req.book?.cover_image ? (
                      <img
                        src={req.book.cover_image}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <BookOpen size={14} className="text-neutral-300" />
                      </div>
                    )}
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-body-sm font-medium text-neutral-900 dark:text-slate-100 truncate">
                      {req.book?.title}
                    </p>
                    <p className="text-caption text-neutral-400 dark:text-slate-500 mt-0.5">
                      Requested {formatDate(req.request_date)}
                    </p>
                  </div>
                  <Badge variant="warning">
                    <Clock size={10} className="inline mr-1" />
                    Pending
                  </Badge>
                  {/* Cancel button */}
                  <button
                    onClick={() => cancelMutation.mutate(req.id)}
                    disabled={cancelMutation.isPending}
                    title="Cancel request"
                    className="ml-1 h-8 w-8 rounded-lg flex items-center justify-center border border-neutral-200 dark:border-slate-600 text-neutral-400 hover:text-danger-500 hover:border-danger-300 dark:hover:text-red-400 transition-colors shrink-0"
                  >
                    {cancelMutation.isPending ? (
                      <Spinner size="sm" />
                    ) : (
                      <X size={14} />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Viewed */}
      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100">
            Recently Viewed
          </h2>
        </div>

        {viewedLoading ? (
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-neutral-100 dark:bg-slate-700 rounded animate-pulse" />
            ))}
          </div>
        ) : recentlyViewed?.length === 0 ? (
          <div className="text-center py-8">
            <BookOpen size={36} className="text-neutral-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-body-md text-neutral-500 dark:text-slate-400">No books viewed yet</p>
            <Link
              to="/student/browse"
              className="text-primary-600 dark:text-primary-400 text-body-sm hover:underline mt-2 block"
            >
              Browse books →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {recentlyViewed?.map((v: any) => (
              <Link key={v.book_id} to={`/student/books/${v.book_id}`} className="group">
                <div className="aspect-[2/3] rounded-lg overflow-hidden bg-neutral-100 dark:bg-slate-700 mb-1">
                  {v.book?.cover_image ? (
                    <img
                      src={v.book.cover_image}
                      alt={v.book?.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen size={20} className="text-neutral-300" />
                    </div>
                  )}
                </div>
                <p className="text-[10px] text-neutral-600 dark:text-slate-400 line-clamp-2 leading-tight">
                  {v.book?.title}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Book Recommendations */}
      {recommendations && !Array.isArray(recommendations) && recommendations.books.length > 0 && (
        <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6 mt-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100">
                Recommended for You
              </h2>
              <p className="text-body-sm text-neutral-500 dark:text-slate-400 mt-0.5">
                Based on your interest in{' '}
                {recommendations.topCategories.map((c: string, i: number) => (
                  <span key={c}>
                    <span className="text-primary-600 dark:text-primary-400 font-medium">{c}</span>
                    {i < recommendations.topCategories.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </p>
            </div>
            <Link
              to="/student/browse"
              className="text-body-sm text-primary-600 dark:text-primary-400 hover:underline shrink-0"
            >
              Browse All →
            </Link>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {recommendations.books.map((book: any) => (              <Link key={book.id} to={`/student/books/${book.id}`} className="group">
                <div className="aspect-[2/3] rounded-lg overflow-hidden bg-neutral-100 dark:bg-slate-700 mb-1.5 relative">
                  {book.cover_image ? (
                    <img
                      src={book.cover_image}
                      alt={book.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen size={20} className="text-neutral-300 dark:text-slate-500" />
                    </div>
                  )}
                  {/* Category chip */}
                  <div className="absolute bottom-1 left-1 right-1">
                    <span className="block truncate text-[9px] font-semibold px-1.5 py-0.5 rounded bg-black/60 text-white text-center">
                      {book.category}
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-neutral-700 dark:text-slate-300 line-clamp-2 leading-tight font-medium">
                  {book.title}
                </p>
                <p className="text-[9px] text-neutral-400 dark:text-slate-500 truncate mt-0.5">
                  {book.author}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Return confirm modal */}
      <ReturnConfirmModal
        isOpen={returnModalOpen}
        onClose={() => {
          setReturnModalOpen(false);
          setReturnTarget(null);
        }}
        transaction={returnTarget}
        onConfirm={() => returnMutation.mutate()}
        loading={returnMutation.isPending}
      />
    </div>
  );
}
