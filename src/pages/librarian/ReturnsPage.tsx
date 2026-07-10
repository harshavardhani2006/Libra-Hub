import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, BookOpen, AlertTriangle, IndianRupee, Bell, BadgeCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { confirmReturn, notifyFinePayment, markFinePaidAndConfirm } from '@/services/returnService';
import { formatDate, relativeTime, daysUntil } from '@/lib/dateUtils';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { TableRowSkeleton } from '@/components/ui/Skeleton';

// ─── Data fetching ──────────────────────────────────────────────────────────

async function fetchReturnRequests() {
  const { data, error } = await supabase
    .from('borrow_transactions')
    .select(`
      *,
      student:profiles!borrow_transactions_student_id_fkey(id, full_name, email, profile_image),
      book:books(id, title, author, cover_image)
    `)
    .eq('status', 'return_requested')
    .order('borrow_date', { ascending: true })
    .limit(100);

  if (error) throw error;
  return data ?? [];
}

// ─── Confirm Return Modal ───────────────────────────────────────────────────

function ConfirmReturnModal({
  isOpen,
  onClose,
  onConfirm,
  loading,
  tx,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
  tx: any | null;
}) {
  if (!tx) return null;
  const overdueDays = daysUntil(tx.due_date);
  const isOverdue = overdueDays < 0;
  const daysLate = isOverdue ? Math.abs(overdueDays) : 0;
  const fineAmount = daysLate * 5;

  return (
    <Modal open={isOpen} onClose={onClose} title="Confirm Book Return">
      <div className="space-y-4">
        {/* Book info */}
        <div className="flex gap-4 p-4 rounded-lg bg-neutral-50 dark:bg-slate-800">
          <div className="w-14 h-20 shrink-0 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden">
            {tx.book?.cover_image ? (
              <img src={tx.book.cover_image} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <BookOpen size={20} className="text-neutral-300" />
              </div>
            )}
          </div>
          <div>
            <p className="font-semibold text-body-md text-neutral-900 dark:text-slate-100 mb-0.5">
              {tx.book?.title}
            </p>
            <p className="text-body-sm text-neutral-500 dark:text-slate-400 mb-2">{tx.book?.author}</p>
            <p className="text-body-sm text-neutral-600 dark:text-slate-300">
              Student: <strong>{tx.student?.full_name}</strong>
            </p>
            <p className="text-body-sm text-neutral-500 dark:text-slate-400">
              Due: {formatDate(tx.due_date)}
              {isOverdue && (
                <span className="ml-2 text-danger-600 dark:text-red-400 font-medium">
                  ({daysLate} day{daysLate !== 1 ? 's' : ''} overdue)
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Fine breakdown */}
        {isOverdue && fineAmount > 0 && (
          <div className="rounded-lg border border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-amber-200 dark:border-amber-700 bg-amber-100/60 dark:bg-amber-900/30">
              <IndianRupee size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
              <p className="text-body-sm font-semibold text-amber-700 dark:text-amber-300">Late Fine Applied</p>
            </div>
            <div className="px-4 py-3 space-y-1.5 text-body-sm">
              <div className="flex justify-between text-neutral-600 dark:text-slate-300">
                <span>Days overdue</span>
                <span className="font-medium">{daysLate} day{daysLate !== 1 ? 's' : ''}</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-slate-300">
                <span>Rate</span>
                <span className="font-medium">₹5 / day</span>
              </div>
              <div className="flex justify-between font-semibold text-amber-700 dark:text-amber-300 pt-1 border-t border-amber-200 dark:border-amber-700">
                <span>Total Fine</span>
                <span>₹{fineAmount}</span>
              </div>
            </div>
            <div className="px-4 py-2.5 border-t border-amber-200 dark:border-amber-700 bg-amber-100/40 dark:bg-amber-900/20">
              <p className="text-caption text-amber-600 dark:text-amber-400 flex items-start gap-1.5">
                <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                This fine will be recorded on the student's account. They must clear it before borrowing again.
              </p>
            </div>
          </div>
        )}

        {!isOverdue && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-success-50 dark:bg-green-900/20 border border-success-200 dark:border-green-700">
            <CheckCircle size={15} className="text-success-600 dark:text-success-400 shrink-0" />
            <p className="text-body-sm text-success-700 dark:text-success-300">
              Returned on time — no fine applicable.
            </p>
          </div>
        )}

        <p className="text-body-sm text-neutral-500 dark:text-slate-400">
          Confirming will: mark returned · increment inventory · add to reading history · notify student · advance reservation queue · check badges.
        </p>

        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} className="flex-1" disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onConfirm} className="flex-1" disabled={loading}>
            {loading ? (
              <><Spinner size="sm" /> Confirming…</>
            ) : (
              <><CheckCircle size={16} /> Confirm Return{fineAmount > 0 ? ` · ₹${fineAmount} Fine` : ''}</>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ReturnsPage() {
  const { success: toastSuccess, error: toastError } = useToast();
  const queryClient = useQueryClient();
  const [confirmTarget, setConfirmTarget] = useState<any | null>(null);
  const [notifyingId, setNotifyingId] = useState<string | null>(null);
  const [paidId, setPaidId] = useState<string | null>(null);

  const { data: transactions, isLoading } = useQuery({
    queryKey: ['return-requests'],
    queryFn: fetchReturnRequests,
  });

  // Standard confirm return (on-time books or overdue where fine stays on account)
  const confirmMutation = useMutation({
    mutationFn: () => confirmReturn(confirmTarget!.id),
    onSuccess: (result) => {
      const fineMsg = result.fineAmount > 0 ? ` A late fine of ₹${result.fineAmount} has been applied.` : '';
      toastSuccess(`Return confirmed for ${confirmTarget?.student?.full_name} — ${confirmTarget?.book?.title}.${fineMsg}`);
      queryClient.invalidateQueries({ queryKey: ['return-requests'] });
      queryClient.invalidateQueries({ queryKey: ['librarian-stats'] });
      setConfirmTarget(null);
    },
    onError: (err: Error) => toastError(err.message),
  });

  // Notify student about fine
  const notifyMutation = useMutation({
    mutationFn: (tx: any) => {
      const days = Math.abs(daysUntil(tx.due_date));
      const fine = days * 5;
      return notifyFinePayment(tx.id, tx.student?.id, tx.book?.title, fine);
    },
    onMutate: (tx) => setNotifyingId(tx.id),
    onSuccess: (_, tx) => {
      toastSuccess(`Notified ${tx.student?.full_name} about their ₹${Math.abs(daysUntil(tx.due_date)) * 5} fine.`);
      setNotifyingId(null);
    },
    onError: (err: Error) => { toastError(err.message); setNotifyingId(null); },
  });

  // Mark fine as paid + confirm return
  const paidMutation = useMutation({
    mutationFn: (tx: any) => markFinePaidAndConfirm(tx.id),
    onMutate: (tx) => setPaidId(tx.id),
    onSuccess: (result, tx) => {
      toastSuccess(`Fine of ₹${result.fineAmount} marked as paid. Return confirmed for ${tx.student?.full_name}.`);
      queryClient.invalidateQueries({ queryKey: ['return-requests'] });
      queryClient.invalidateQueries({ queryKey: ['librarian-stats'] });
      setPaidId(null);
    },
    onError: (err: Error) => { toastError(err.message); setPaidId(null); },
  });

  return (
    <div className="page-enter">
      <div className="mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
          Return Requests
        </h1>
        <p className="text-body-md text-neutral-500 dark:text-slate-400 mt-1">
          Confirm physical receipt of returned books. For overdue books, collect the fine before confirming.
        </p>
      </div>

      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-body-sm">
            <thead>
              <tr className="border-b border-neutral-100 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800">
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Student</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Book</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Borrowed On</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Due Date</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Days Overdue</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Est. Fine</th>
                <th className="text-right px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => <TableRowSkeleton key={i} cols={7} />)
              ) : transactions?.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-16">
                    <CheckCircle size={36} className="text-neutral-200 dark:text-slate-600 mx-auto mb-3" />
                    <p className="text-body-md text-neutral-400 dark:text-slate-500">No pending return requests</p>
                  </td>
                </tr>
              ) : (
                transactions?.map((tx: any) => {
                  const days = daysUntil(tx.due_date);
                  const isOverdue = days < 0;
                  const daysLate = isOverdue ? Math.abs(days) : 0;
                  const fineAmount = daysLate * 5;
                  const isNotifying = notifyingId === tx.id;
                  const isMarkingPaid = paidId === tx.id;

                  return (
                    <tr
                      key={tx.id}
                      className={`border-b border-neutral-50 dark:border-slate-800 transition-colors ${
                        isOverdue
                          ? 'bg-amber-50/30 dark:bg-amber-900/5 hover:bg-amber-50/60 dark:hover:bg-amber-900/10'
                          : 'hover:bg-neutral-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {/* Student */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-slate-600 flex items-center justify-center text-primary-600 dark:text-primary-400 font-semibold text-sm shrink-0 overflow-hidden">
                            {tx.student?.profile_image ? (
                              <img src={tx.student.profile_image} alt="" className="w-full h-full object-cover" />
                            ) : (
                              tx.student?.full_name?.charAt(0) ?? '?'
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-neutral-900 dark:text-slate-100 max-w-[120px] truncate">
                              {tx.student?.full_name}
                            </p>
                            <p className="text-caption text-neutral-400 dark:text-slate-500 max-w-[120px] truncate">
                              {tx.student?.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Book */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-11 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden shrink-0">
                            {tx.book?.cover_image ? (
                              <img src={tx.book.cover_image} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <BookOpen size={12} className="text-neutral-300" />
                              </div>
                            )}
                          </div>
                          <p className="font-medium text-neutral-900 dark:text-slate-100 max-w-[140px] truncate">
                            {tx.book?.title}
                          </p>
                        </div>
                      </td>

                      {/* Borrowed on */}
                      <td className="px-4 py-3 text-neutral-500 dark:text-slate-400 whitespace-nowrap">
                        {relativeTime(tx.borrow_date)}
                      </td>

                      {/* Due date */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={isOverdue ? 'text-danger-600 dark:text-red-400 font-medium' : 'text-neutral-700 dark:text-slate-200'}>
                          {formatDate(tx.due_date)}
                        </span>
                      </td>

                      {/* Days overdue */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 text-danger-600 dark:text-red-400 font-medium">
                            <AlertTriangle size={13} />
                            {daysLate}d overdue
                          </span>
                        ) : (
                          <span className="text-success-600 dark:text-success-400">On time</span>
                        )}
                      </td>

                      {/* Est. fine */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                            <IndianRupee size={12} />
                            {fineAmount}
                          </span>
                        ) : (
                          <span className="text-neutral-300 dark:text-slate-600">—</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2 flex-wrap">
                          {isOverdue ? (
                            <>
                              {/* Notify student about fine */}
                              <button
                                onClick={() => notifyMutation.mutate(tx)}
                                disabled={isNotifying}
                                title="Send fine payment reminder to student"
                                className="h-8 px-2.5 rounded-lg border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40 flex items-center gap-1.5 text-body-sm font-medium transition-colors disabled:opacity-60"
                              >
                                {isNotifying ? <Spinner size="sm" /> : <Bell size={13} />}
                                Notify
                              </button>

                              {/* Mark fine as paid + confirm return */}
                              <button
                                onClick={() => paidMutation.mutate(tx)}
                                disabled={isMarkingPaid}
                                title="Mark fine as paid (cash collected) and confirm return"
                                className="h-8 px-2.5 rounded-lg border border-success-200 dark:border-green-700 bg-success-50 dark:bg-green-900/20 text-success-700 dark:text-success-400 hover:bg-success-100 dark:hover:bg-green-900/40 flex items-center gap-1.5 text-body-sm font-medium transition-colors disabled:opacity-60"
                              >
                                {isMarkingPaid ? <Spinner size="sm" /> : <BadgeCheck size={13} />}
                                Fine Paid
                              </button>

                              {/* Confirm return without marking fine paid */}
                              <button
                                onClick={() => setConfirmTarget(tx)}
                                className="h-8 px-2.5 rounded-lg border border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40 flex items-center gap-1.5 text-body-sm font-medium transition-colors"
                              >
                                <CheckCircle size={13} />
                                Confirm
                              </button>
                            </>
                          ) : (
                            /* On-time return — just confirm */
                            <button
                              onClick={() => setConfirmTarget(tx)}
                              className="h-8 px-3 rounded-lg bg-success-50 dark:bg-green-900/30 text-success-700 dark:text-success-400 border border-success-200 dark:border-green-700 hover:bg-success-100 flex items-center gap-1.5 text-body-sm font-medium transition-colors"
                            >
                              <CheckCircle size={14} />
                              Confirm Return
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

      <ConfirmReturnModal
        isOpen={!!confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={() => confirmMutation.mutate()}
        loading={confirmMutation.isPending}
        tx={confirmTarget}
      />
    </div>
  );
}
