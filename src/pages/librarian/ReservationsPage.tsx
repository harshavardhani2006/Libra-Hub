import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, BookOpen, Users, Clock, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatDate, relativeTime } from '@/lib/dateUtils';
import { Badge } from '@/components/ui/Badge';
import { TableRowSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

// ─── Data fetching ─────────────────────────────────────────────────────────

async function fetchReservations() {
  const { data, error } = await supabase
    .from('reservations')
    .select(`
      *,
      student:profiles!reservations_student_id_fkey(id, full_name, email, profile_image),
      book:books(id, title, author, cover_image, total_copies)
    `)
    .in('status', ['waiting', 'available'])
    .order('book_id')
    .order('queue_position', { ascending: true });

  if (error) throw error;

  const map = new Map<string, { book: any; reservations: any[] }>();
  for (const r of data ?? []) {
    if (!map.has(r.book_id)) map.set(r.book_id, { book: r.book, reservations: [] });
    map.get(r.book_id)!.reservations.push(r);
  }
  return Array.from(map.values());
}

async function cancelReservation(reservationId: string, queuePosition: number, bookId: string) {
  // Mark as cancelled
  const { error } = await supabase
    .from('reservations')
    .update({ status: 'cancelled' })
    .eq('id', reservationId);
  if (error) throw new Error(error.message);

  // Recalculate queue positions
  const { error: rpcErr } = await supabase.rpc('recalculate_queue_positions', {
    p_book_id: bookId,
    p_cancelled_position: queuePosition,
  });
  if (rpcErr) throw new Error(rpcErr.message);
}

// ─── Status badge ──────────────────────────────────────────────────────────

function reservationBadge(status: string) {
  if (status === 'available') return <Badge variant="success">Available</Badge>;
  return <Badge variant="warning">Waiting</Badge>;
}

// ─── Expandable book row ───────────────────────────────────────────────────

function BookReservationGroup({
  book,
  reservations,
  onCancel,
}: {
  book: any;
  reservations: any[];
  onCancel: (reservationId: string, queuePosition: number, bookId: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const waitingCount = reservations.filter(r => r.status === 'waiting').length;
  const availableCount = reservations.filter(r => r.status === 'available').length;
  const nextStudent = reservations.find(r => r.queue_position === 1);

  return (
    <>
      {/* Book summary row */}
      <tr
        className="border-b border-neutral-50 dark:border-slate-800 hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
        onClick={() => setExpanded(v => !v)}
      >
        <td className="px-4 py-3 w-8">
          {expanded
            ? <ChevronDown size={16} className="text-neutral-400" />
            : <ChevronRight size={16} className="text-neutral-400" />}
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-12 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden shrink-0">
              {book?.cover_image
                ? <img src={book.cover_image} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center"><BookOpen size={14} className="text-neutral-300" /></div>}
            </div>
            <div>
              <p className="font-medium text-body-sm text-neutral-900 dark:text-slate-100">{book?.title}</p>
              <p className="text-caption text-neutral-400 dark:text-slate-500">{book?.author}</p>
            </div>
          </div>
        </td>
        <td className="px-4 py-3">
          <span className="flex items-center gap-1.5 text-body-sm text-neutral-700 dark:text-slate-200">
            <Users size={14} className="text-neutral-400" />
            {waitingCount} waiting
            {availableCount > 0 && (
              <span className="ml-1 text-success-600 dark:text-success-400">· {availableCount} notified</span>
            )}
          </span>
        </td>
        <td className="px-4 py-3">
          {nextStudent ? (
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-slate-600 flex items-center justify-center text-primary-600 dark:text-primary-400 text-xs font-semibold shrink-0 overflow-hidden">
                {nextStudent.student?.profile_image
                  ? <img src={nextStudent.student.profile_image} alt="" className="w-full h-full object-cover" />
                  : nextStudent.student?.full_name?.charAt(0) ?? '?'}
              </div>
              <span className="text-body-sm text-neutral-700 dark:text-slate-200">{nextStudent.student?.full_name}</span>
            </div>
          ) : (
            <span className="text-caption text-neutral-400">—</span>
          )}
        </td>
        <td className="px-4 py-3">
          {availableCount > 0
            ? <Badge variant="success">Book Available</Badge>
            : <Badge variant="warning">All Copies Out</Badge>}
        </td>
        <td className="px-4 py-3 text-body-sm text-neutral-500 dark:text-slate-400">
          {reservations.find(r => r.status === 'available' && r.expires_at) ? (
            <span className="text-danger-600 dark:text-red-400">
              <Clock size={12} className="inline mr-1" />
              {formatDate(reservations.find(r => r.expires_at)!.expires_at)}
            </span>
          ) : (
            <span className="text-neutral-300 dark:text-slate-600">—</span>
          )}
        </td>
      </tr>

      {/* Expanded queue rows */}
      {expanded && (
        <tr>
          <td colSpan={6} className="bg-neutral-50 dark:bg-slate-800/50 px-4 py-2">
            <table className="w-full text-body-sm">
              <thead>
                <tr className="text-caption text-neutral-400 dark:text-slate-500 uppercase tracking-wide">
                  <th className="text-left py-2 px-2 font-semibold">#</th>
                  <th className="text-left py-2 px-2 font-semibold">Student</th>
                  <th className="text-left py-2 px-2 font-semibold">Reserved</th>
                  <th className="text-left py-2 px-2 font-semibold">Status</th>
                  <th className="text-left py-2 px-2 font-semibold">Notified</th>
                  <th className="text-left py-2 px-2 font-semibold">Expires</th>
                  <th className="text-left py-2 px-2 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {reservations.map(r => (
                  <tr key={r.id} className="border-t border-neutral-100 dark:border-slate-700">
                    <td className="py-2 px-2 font-semibold text-primary-600 dark:text-primary-400">
                      #{r.queue_position}
                    </td>
                    <td className="py-2 px-2">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-slate-600 flex items-center justify-center text-primary-600 dark:text-primary-400 text-xs font-semibold shrink-0 overflow-hidden">
                          {r.student?.profile_image
                            ? <img src={r.student.profile_image} alt="" className="w-full h-full object-cover" />
                            : r.student?.full_name?.charAt(0) ?? '?'}
                        </div>
                        <div>
                          <p className="text-neutral-900 dark:text-slate-100">{r.student?.full_name}</p>
                          <p className="text-caption text-neutral-400 dark:text-slate-500">{r.student?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-neutral-500 dark:text-slate-400">
                      {relativeTime(r.reservation_date)}
                    </td>
                    <td className="py-2 px-2">{reservationBadge(r.status)}</td>
                    <td className="py-2 px-2 text-neutral-500 dark:text-slate-400">
                      {r.notified_at ? relativeTime(r.notified_at) : '—'}
                    </td>
                    <td className="py-2 px-2 text-neutral-500 dark:text-slate-400">
                      {r.expires_at ? formatDate(r.expires_at) : '—'}
                    </td>
                    <td className="py-2 px-2">
                      <button
                        onClick={e => { e.stopPropagation(); onCancel(r.id, r.queue_position, r.book_id); }}
                        title="Cancel this reservation"
                        className="flex items-center gap-1 px-2 py-1 rounded-md border border-danger-200 dark:border-red-700 text-danger-600 dark:text-red-400 hover:bg-danger-50 dark:hover:bg-red-900/20 text-caption font-medium transition-colors"
                      >
                        <X size={12} />
                        Cancel
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </td>
        </tr>
      )}
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ReservationsPage() {
  const queryClient = useQueryClient();
  const { success: toastSuccess, error: toastError } = useToast();

  const { data: groups, isLoading } = useQuery({
    queryKey: ['reservations-grouped'],
    queryFn: fetchReservations,
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, pos, bookId }: { id: string; pos: number; bookId: string }) =>
      cancelReservation(id, pos, bookId),
    onSuccess: () => {
      toastSuccess('Reservation cancelled and queue updated.');
      queryClient.invalidateQueries({ queryKey: ['reservations-grouped'] });
    },
    onError: (err: Error) => toastError(err.message),
  });

  return (
    <div className="page-enter">
      <div className="mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
          Reservations
        </h1>
        <p className="text-body-md text-neutral-500 dark:text-slate-400 mt-1">
          View and manage the reservation queue for all books.
        </p>
      </div>

      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-body-sm">
            <thead>
              <tr className="border-b border-neutral-100 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800">
                <th className="w-8 px-4 py-3" />
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Book</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Queue</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Next Student</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3 text-caption font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wide">Expires</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
              ) : !groups?.length ? (
                <tr>
                  <td colSpan={6} className="text-center py-16">
                    <BookOpen size={36} className="text-neutral-200 dark:text-slate-600 mx-auto mb-3" />
                    <p className="text-body-md text-neutral-400 dark:text-slate-500">No active reservations</p>
                  </td>
                </tr>
              ) : (
                groups.map(g => (
                  <BookReservationGroup
                    key={g.book?.id}
                    book={g.book}
                    reservations={g.reservations}
                    onCancel={(id, pos, bookId) =>
                      cancelMutation.mutate({ id, pos, bookId })
                    }
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
