import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, ArrowLeft, Clock, AlertTriangle, ChevronUp, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { submitReturnRequest } from '@/services/returnService';
import { formatDate, daysUntil, relativeTime } from '@/lib/dateUtils';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { TableRowSkeleton } from '@/components/ui/Skeleton';
import { RateAndReviewForm } from '@/features/student/reviews/RateAndReviewForm';
import type { BorrowTransactionStatus } from '@/types/database.types';

type TabKey = 'active' | 'returned' | 'all';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'active', label: 'Active' },
  { key: 'returned', label: 'Completed' },
  { key: 'all', label: 'All' },
];

// ─── Data fetching ──────────────────────────────────────────────────────────

async function fetchTransactions(userId: string, tab: TabKey) {
  let q = supabase
    .from('borrow_transactions')
    .select('*, book:books(id, title, author, cover_image, category)')
    .eq('student_id', userId)
    .order('borrow_date', { ascending: false })
    .limit(100);

  if (tab === 'active') {
    q = q.in('status', ['active', 'renewal_requested', 'return_requested', 'overdue']);
  } else if (tab === 'returned') {
    q = q.eq('status', 'returned');
  }

  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

// ─── Status badge ──────────────────────────────────────────────────────────

function txStatusBadge(status: BorrowTransactionStatus) {
  switch (status) {
    case 'active':             return <Badge variant="success">Active</Badge>;
    case 'overdue':            return <Badge variant="danger">Overdue</Badge>;
    case 'renewal_requested':  return <Badge variant="warning">Renewal Pending</Badge>;
    case 'return_requested':   return <Badge variant="info">Return Pending</Badge>;    case 'returned':           return <Badge variant="neutral">Returned</Badge>;
    default:                   return <Badge variant="neutral">{status}</Badge>;
  }
}

// ─── Review modal ───────────────────────────────────────────────────────────

function ReviewModal({
  isOpen,
  onClose,
  tx,
}: {
  isOpen: boolean;
  onClose: () => void;
  tx: any | null;
}) {
  if (!tx) return null;
  return (
    <Modal open={isOpen} onClose={onClose} title="Rate & Review">
      <div className="space-y-4">
        {/* Book info */}
        <div className="flex items-center gap-3 p-3 rounded-lg bg-neutral-50 dark:bg-slate-800">
          <div className="w-10 h-14 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden shrink-0">
            {tx.book?.cover_image ? (
              <img src={tx.book.cover_image} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <BookOpen size={16} className="text-neutral-300" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-body-md text-neutral-900 dark:text-slate-100 truncate">
              {tx.book?.title}
            </p>
            <p className="text-body-sm text-neutral-500 dark:text-slate-400 truncate">
              {tx.book?.author}
            </p>
          </div>
        </div>

        {/* Inline review form */}
        <RateAndReviewForm bookId={tx.book?.id} />
      </div>
    </Modal>
  );
}

// ─── Return confirm dialog ──────────────────────────────────────────────────

function ReturnConfirmModal({
  isOpen, onClose, onConfirm, loading, tx,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
  tx: any | null;
}) {
  if (!tx) return null;
  return (
    <Modal open={isOpen} onClose={onClose} title="Submit Return Request">
      <div className="space-y-4">
        <p className="text-body-md text-neutral-700 dark:text-slate-200">
          Confirm that you wish to return{' '}
          <strong>"{tx.book?.title ?? 'this book'}"</strong>?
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
              <><Spinner size="sm" /> Submitting…</>
            ) : (
              <><ArrowLeft size={16} /> Confirm Return</>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function HistoryPage() {
  const { user } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabKey>('active');
  const [returnTarget, setReturnTarget] = useState<any | null>(null);
  const [reviewTarget, setReviewTarget] = useState<any | null>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const handler = () => setShowTop(window.scrollY > 400);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const { data: transactions, isLoading } = useQuery({
    queryKey: ['reading-history', user?.id, activeTab],
    queryFn: () => fetchTransactions(user!.id, activeTab),
    enabled: !!user,
  });

  const returnMutation = useMutation({
    mutationFn: () =>
      submitReturnRequest(returnTarget!.id, returnTarget?.book?.title ?? 'Book'),
    onSuccess: () => {
      toastSuccess('Return request submitted. Please bring the book to the library.');
      queryClient.invalidateQueries({ queryKey: ['reading-history', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['upcoming-returns', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['student-stats'] });
      // Prompt to review after submitting return
      const target = returnTarget;
      setReturnTarget(null);
      setReviewTarget(target);
    },
    onError: (err: Error) => toastError(err.message),
  });

  // Compute per-row action availability
  function canReturn(tx: any) {
    return tx.status === 'active' || tx.status === 'overdue' || tx.status === 'renewal_requested';
  }

  return (
    <div className="page-enter">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
          Reading History
        </h1>
        <p className="text-body-md text-neutral-500 dark:text-slate-400 mt-1">
          Track all your borrow transactions.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-neutral-200 dark:border-slate-700 mb-6">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-5 py-3 text-body-md font-medium relative transition-colors focus:outline-none
              ${activeTab === t.key
                ? 'text-primary-600 dark:text-primary-400'
                : 'text-neutral-500 dark:text-slate-400 hover:text-neutral-700 dark:hover:text-slate-200'
              }`}
          >
            {t.label}
            {activeTab === t.key && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 dark:bg-primary-400" />
            )}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-body-sm">
            <thead>
              <tr className="border-b border-neutral-100 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800">
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Book</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Borrowed</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Due Date</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Returned</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Status</th>
                <th className="text-right px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
              ) : transactions?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-16">
                    <BookOpen size={36} className="text-neutral-200 dark:text-slate-600 mx-auto mb-3" />
                    <p className="text-body-md text-neutral-400 dark:text-slate-500">
                      {activeTab === 'active' ? 'No active borrowings' : 'No history yet'}
                    </p>
                    <Link
                      to="/student/browse"
                      className="text-primary-600 dark:text-primary-400 text-body-sm hover:underline mt-2 block"
                    >
                      Browse books →
                    </Link>
                  </td>
                </tr>
              ) : (
                transactions?.map((tx: any) => {
                  const days = daysUntil(tx.due_date);
                  const isOverdue = tx.status === 'overdue' || (tx.status === 'active' && days < 0);

                  return (
                    <tr
                      key={tx.id}
                      className="border-b border-neutral-50 dark:border-slate-800 hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      {/* Book */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-11 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden shrink-0">
                            {tx.book?.cover_image ? (
                              <img src={tx.book.cover_image} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <BookOpen size={12} className="text-neutral-300" />
                              </div>
                            )}
                          </div>
                          <div>
                            <Link
                              to={`/student/books/${tx.book?.id}`}
                              className="font-medium text-neutral-900 dark:text-slate-100 hover:text-primary-600 dark:hover:text-primary-400 max-w-[180px] truncate block"
                            >
                              {tx.book?.title}
                            </Link>
                            <p className="text-caption text-neutral-400 dark:text-slate-500">
                              {tx.book?.author}
                            </p>
                          </div>
                        </div>
                      </td>
                      {/* Borrowed on */}
                      <td className="px-4 py-3 text-neutral-500 dark:text-slate-400 whitespace-nowrap">
                        {relativeTime(tx.borrow_date)}
                      </td>
                      {/* Due date */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={isOverdue ? 'text-danger-600 dark:text-red-400 font-medium flex items-center gap-1' : 'text-neutral-700 dark:text-slate-200'}>
                          {isOverdue && <AlertTriangle size={12} />}
                          {formatDate(tx.due_date)}
                        </span>
                      </td>
                      {/* Returned on */}
                      <td className="px-4 py-3 text-neutral-500 dark:text-slate-400 whitespace-nowrap">
                        {tx.return_date ? relativeTime(tx.return_date) : '—'}
                      </td>
                      {/* Status */}
                      <td className="px-4 py-3">{txStatusBadge(tx.status)}</td>
                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {/* Return button */}
                          {canReturn(tx) && (
                            <button
                              onClick={() => setReturnTarget(tx)}
                              title="Submit return request"
                              className="h-8 px-3 rounded-lg border border-neutral-200 dark:border-slate-600 text-neutral-500 dark:text-slate-400 hover:text-danger-500 hover:border-danger-300 dark:hover:text-red-400 flex items-center gap-1.5 text-body-sm font-medium transition-colors"
                            >
                              <ArrowLeft size={13} />
                              Return
                            </button>
                          )}
                          {/* Return pending indicator */}
                          {tx.status === 'return_requested' && (
                            <span className="h-8 px-3 rounded-lg bg-info-50 dark:bg-blue-900/30 text-info-600 dark:text-blue-400 border border-info-200 dark:border-blue-700 flex items-center gap-1.5 text-body-sm">
                              <Clock size={12} className="animate-pulse" /> Return Pending
                            </span>
                          )}
                          {/* Rate & Review button for returned books */}
                          {tx.status === 'returned' && (
                            <button
                              onClick={() => setReviewTarget(tx)}
                              title="Rate and review this book"
                              className="h-8 px-3 rounded-lg border border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40 flex items-center gap-1.5 text-body-sm font-medium transition-colors"
                            >
                              <Star size={13} className="fill-amber-400 text-amber-400" />
                              Rate & Review
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Return confirm modal */}
      <ReturnConfirmModal
        isOpen={!!returnTarget}
        onClose={() => setReturnTarget(null)}
        onConfirm={() => returnMutation.mutate()}
        loading={returnMutation.isPending}
        tx={returnTarget}
      />

      {/* Rate & Review modal */}
      <ReviewModal
        isOpen={!!reviewTarget}
        onClose={() => setReviewTarget(null)}
        tx={reviewTarget}
      />

      {/* Back to top */}
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-8 right-6 z-40 w-11 h-11 rounded-full
                     bg-primary-600 hover:bg-primary-500 text-white shadow-lg
                     flex items-center justify-center
                     transition-all duration-200 animate-fade-slide-up"
        >
          <ChevronUp size={20} />
        </button>
      )}
    </div>
  );
}
