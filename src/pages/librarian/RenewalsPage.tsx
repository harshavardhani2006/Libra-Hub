import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, XCircle, RotateCcw, BookOpen } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { approveRenewal, rejectRenewal } from '@/services/renewalService';
import { formatDate, relativeTime } from '@/lib/dateUtils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { TableRowSkeleton } from '@/components/ui/Skeleton';

type TabKey = 'pending' | 'approved' | 'rejected';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

async function fetchRenewals(tab: TabKey) {
  const { data, error } = await supabase
    .from('renewal_requests')
    .select(`
      *,
      student:profiles!renewal_requests_student_id_fkey(id, full_name, email, profile_image),
      book:books(id, title, author, cover_image)
    `)
    .eq('status', tab)
    .order('request_date', { ascending: tab === 'pending' })
    .limit(100);

  if (error) throw error;
  return data ?? [];
}

// ─── Reject Modal ────────────────────────────────────────────────────────────

function RejectModal({
  isOpen,
  onClose,
  onConfirm,
  loading,
  studentName,
  bookTitle,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  loading: boolean;
  studentName: string;
  bookTitle: string;
}) {
  const [reason, setReason] = useState('');
  return (
    <Modal open={isOpen} onClose={onClose} title="Reject Renewal Request">
      <div className="space-y-4">
        <p className="text-body-sm text-neutral-600 dark:text-slate-300">
          Rejecting renewal for <strong>{studentName}</strong> — <strong>"{bookTitle}"</strong>.
        </p>
        <Textarea
          label="Reason (optional)"
          placeholder="Enter rejection reason…"
          value={reason}
          onChange={e => setReason(e.target.value)}
          rows={3}
        />
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} className="flex-1" disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => { onConfirm(reason); setReason(''); }}
            className="flex-1"
            disabled={loading}
          >
            {loading ? <><Spinner size="sm" /> Rejecting…</> : <><XCircle size={16} /> Reject</>}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function statusBadge(status: string) {
  switch (status) {
    case 'pending':  return <Badge variant="warning">Pending</Badge>;
    case 'approved': return <Badge variant="success">Approved</Badge>;
    case 'rejected': return <Badge variant="danger">Rejected</Badge>;
    default:         return <Badge variant="neutral">{status}</Badge>;
  }
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function RenewalsPage() {
  const { success: toastSuccess, error: toastError } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabKey>('pending');
  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);

  const { data: renewals, isLoading } = useQuery({
    queryKey: ['renewal-requests', activeTab],
    queryFn: () => fetchRenewals(activeTab),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['renewal-requests'] });
    queryClient.invalidateQueries({ queryKey: ['upcoming-returns'] });
  };

  const approveMutation = useMutation({
    mutationFn: (id: string) => approveRenewal(id),
    onMutate: (id) => setActioningId(id),
    onSuccess: () => {
      toastSuccess('Renewal approved. Due date extended by 7 days.');
      invalidate();
      setActioningId(null);
    },
    onError: (err: Error) => { toastError(err.message); setActioningId(null); },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      rejectRenewal(id, reason || undefined),
    onMutate: ({ id }) => setActioningId(id),
    onSuccess: () => {
      toastSuccess('Renewal rejected.');
      invalidate();
      setRejectTarget(null);
      setActioningId(null);
    },
    onError: (err: Error) => { toastError(err.message); setActioningId(null); },
  });

  return (
    <div className="page-enter">
      <div className="mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
          Renewal Requests
        </h1>
        <p className="text-body-md text-neutral-500 dark:text-slate-400 mt-1">
          Approve or reject student renewal requests (+7 day extension).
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
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Student</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Book</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Current Due</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">New Due (+7d)</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Requested</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Status</th>
                {activeTab === 'pending' && (
                  <th className="text-right px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRowSkeleton key={i} cols={activeTab === 'pending' ? 7 : 6} />
                ))
              ) : renewals?.length === 0 ? (
                <tr>
                  <td colSpan={activeTab === 'pending' ? 7 : 6} className="text-center py-16">
                    <RotateCcw size={36} className="text-neutral-200 dark:text-slate-600 mx-auto mb-3" />
                    <p className="text-body-md text-neutral-400 dark:text-slate-500">
                      No {activeTab} renewal requests
                    </p>
                  </td>
                </tr>
              ) : (
                renewals?.map((ren: any) => (
                  <tr
                    key={ren.id}
                    className="border-b border-neutral-50 dark:border-slate-800 hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    {/* Student */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-slate-600 flex items-center justify-center text-primary-600 dark:text-primary-400 font-semibold text-sm shrink-0 overflow-hidden">
                          {ren.student?.profile_image ? (
                            <img src={ren.student.profile_image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            ren.student?.full_name?.charAt(0) ?? '?'
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-neutral-900 dark:text-slate-100 max-w-[120px] truncate">
                            {ren.student?.full_name}
                          </p>
                          <p className="text-caption text-neutral-400 dark:text-slate-500 max-w-[120px] truncate">
                            {ren.student?.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    {/* Book */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-11 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden shrink-0">
                          {ren.book?.cover_image ? (
                            <img src={ren.book.cover_image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen size={12} className="text-neutral-300" />
                            </div>
                          )}
                        </div>
                        <p className="font-medium text-neutral-900 dark:text-slate-100 max-w-[140px] truncate">
                          {ren.book?.title}
                        </p>
                      </div>
                    </td>
                    {/* Current due */}
                    <td className="px-4 py-3 text-neutral-700 dark:text-slate-200 whitespace-nowrap">
                      {formatDate(ren.current_due_date)}
                    </td>
                    {/* New due */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-medium text-success-700 dark:text-success-400">
                        {formatDate(ren.new_due_date)}
                      </span>
                    </td>
                    {/* Requested */}
                    <td className="px-4 py-3 text-neutral-500 dark:text-slate-400 whitespace-nowrap">
                      {relativeTime(ren.request_date)}
                    </td>
                    {/* Status */}
                    <td className="px-4 py-3">{statusBadge(ren.status)}</td>
                    {/* Actions */}
                    {activeTab === 'pending' && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => approveMutation.mutate(ren.id)}
                            disabled={actioningId === ren.id}
                            className="h-8 px-3 rounded-lg bg-success-50 dark:bg-green-900/30 text-success-700 dark:text-success-400 border border-success-200 dark:border-green-700 hover:bg-success-100 flex items-center gap-1.5 text-body-sm font-medium transition-colors disabled:opacity-50"
                          >
                            {actioningId === ren.id && approveMutation.isPending ? (
                              <Spinner size="sm" />
                            ) : (
                              <CheckCircle size={14} />
                            )}
                            Approve
                          </button>
                          <button
                            onClick={() => setRejectTarget(ren)}
                            disabled={actioningId === ren.id}
                            className="h-8 px-3 rounded-lg bg-danger-50 dark:bg-red-900/30 text-danger-600 dark:text-red-400 border border-danger-200 dark:border-red-700 hover:bg-danger-100 flex items-center gap-1.5 text-body-sm font-medium transition-colors disabled:opacity-50"
                          >
                            <XCircle size={14} />
                            Reject
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {rejectTarget && (
        <RejectModal
          isOpen={!!rejectTarget}
          onClose={() => setRejectTarget(null)}
          onConfirm={(reason) => rejectMutation.mutate({ id: rejectTarget.id, reason })}
          loading={rejectMutation.isPending}
          studentName={rejectTarget.student?.full_name ?? 'Student'}
          bookTitle={rejectTarget.book?.title ?? 'Book'}
        />
      )}
    </div>
  );
}
