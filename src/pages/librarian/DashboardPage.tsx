import { useQuery } from '@tanstack/react-query';
import { BookOpen, CheckCircle, TrendingUp, Clock, Users, Bookmark, AlertTriangle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useCountUp } from '@/hooks/useCountUp';
import { StatCardSkeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';

async function fetchLibrarianStats() {
  const [totalBooks, availBooks, borrowed, pending, reservations, students] = await Promise.all([
    supabase.from('books').select('id', { count: 'exact', head: true }),
    supabase.from('books').select('available_copies').then(r =>
      r.data?.reduce((s, b) => s + (b.available_copies ?? 0), 0) ?? 0),
    supabase.from('borrow_transactions').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('borrow_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('reservations').select('id', { count: 'exact', head: true }).in('status', ['waiting', 'available']),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
  ]);
  return {
    totalBooks: totalBooks.count ?? 0,
    availBooks: typeof availBooks === 'number' ? availBooks : 0,
    borrowed: borrowed.count ?? 0,
    pending: pending.count ?? 0,
    reservations: reservations.count ?? 0,
    students: students.count ?? 0,
  };
}

async function fetchTodayRequests() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const { data } = await supabase
    .from('borrow_requests')
    .select('*, student:profiles(full_name, profile_image), book:books(title, cover_image)')
    .eq('status', 'pending')
    .gte('request_date', today.toISOString())
    .order('request_date', { ascending: true })
    .limit(5);
  return data ?? [];
}

async function fetchDueToday() {
  const today = new Date();
  const start = new Date(today); start.setHours(0, 0, 0, 0);
  const end = new Date(today); end.setHours(23, 59, 59, 999);
  const { data } = await supabase
    .from('borrow_transactions')
    .select('*, student:profiles(full_name, profile_image), book:books(title, cover_image)')
    .neq('status', 'returned')
    .gte('due_date', start.toISOString())
    .lte('due_date', end.toISOString())
    .limit(5);
  return data ?? [];
}

async function fetchOverdue() {
  const { data } = await supabase
    .from('borrow_transactions')
    .select('*, student:profiles(full_name), book:books(title)')
    .eq('status', 'overdue')
    .order('due_date', { ascending: true })
    .limit(5);
  return data ?? [];
}

function StatCard({ icon, value, label, color }: { icon: React.ReactNode; value: number; label: string; color: string }) {
  const displayed = useCountUp(value, 600, true);
  return (
    <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-5">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}>{icon}</div>
      <p className="font-display font-bold text-3xl text-neutral-900 dark:text-slate-100 mb-1">{displayed.toLocaleString()}</p>
      <p className="text-body-sm text-neutral-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

export default function LibrarianDashboardPage() {
  const { profile } = useAuth();

  const { data: stats, isLoading: statsLoading } = useQuery({ queryKey: ['librarian-stats'], queryFn: fetchLibrarianStats });
  const { data: todayReqs } = useQuery({ queryKey: ['today-requests'], queryFn: fetchTodayRequests });
  const { data: dueToday } = useQuery({ queryKey: ['due-today'], queryFn: fetchDueToday });
  const { data: overdue } = useQuery({ queryKey: ['overdue-books'], queryFn: fetchOverdue });

  const CARDS = [
    { key: 'totalBooks',   label: 'Total Books',          icon: <BookOpen size={20} className="text-primary-600" />,  color: 'bg-primary-50 dark:bg-slate-700' },
    { key: 'availBooks',   label: 'Available Books',       icon: <CheckCircle size={20} className="text-green-600" />, color: 'bg-green-50 dark:bg-slate-700' },
    { key: 'borrowed',     label: 'Active Borrowings',     icon: <TrendingUp size={20} className="text-indigo-600" />, color: 'bg-indigo-50 dark:bg-slate-700' },
    { key: 'pending',      label: 'Pending Requests',      icon: <Clock size={20} className="text-amber-600" />,       color: 'bg-amber-50 dark:bg-slate-700' },
    { key: 'reservations', label: 'Active Reservations',   icon: <Bookmark size={20} className="text-violet-600" />,   color: 'bg-violet-50 dark:bg-slate-700' },
    { key: 'students',     label: 'Registered Students',   icon: <Users size={20} className="text-teal-600" />,        color: 'bg-teal-50 dark:bg-slate-700' },
  ];

  return (
    <div className="page-enter">
      <div className="mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
          Librarian Dashboard
        </h1>
        <p className="text-body-md text-neutral-500 dark:text-slate-400 mt-1">
          Welcome back, {profile?.full_name?.split(' ')[0]}. Here's today's overview.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        {statsLoading
          ? Array.from({ length: 6 }).map((_, i) => <StatCardSkeleton key={i} />)
          : CARDS.map(c => (
              <StatCard key={c.key} icon={c.icon} value={stats?.[c.key as keyof typeof stats] as number ?? 0} label={c.label} color={c.color} />
            ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Requests */}
        <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6">
          <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100 mb-5">
            Today's Borrow Requests
          </h2>
          {!todayReqs?.length ? (
            <div className="text-center py-6">
              <CheckCircle size={32} className="text-success-500 mx-auto mb-2" />
              <p className="text-body-sm text-neutral-500 dark:text-slate-400">No new requests today</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayReqs.map((req: any) => (
                <div key={req.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-neutral-50 dark:hover:bg-slate-700/50 transition-colors">
                  <Avatar name={req.student?.full_name} src={req.student?.profile_image} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-body-sm font-medium text-neutral-900 dark:text-slate-100 truncate">{req.student?.full_name}</p>
                    <p className="text-caption text-neutral-400 dark:text-slate-500 truncate">{req.book?.title}</p>
                  </div>
                  <Badge variant="warning">Pending</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Due Today */}
        <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6">
          <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100 mb-5">
            Due Today
          </h2>
          {!dueToday?.length ? (
            <div className="text-center py-6">
              <CheckCircle size={32} className="text-success-500 mx-auto mb-2" />
              <p className="text-body-sm text-neutral-500 dark:text-slate-400">No books due today</p>
            </div>
          ) : (
            <div className="space-y-3">
              {dueToday.map((tx: any) => (
                <div key={tx.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-neutral-50 dark:hover:bg-slate-700/50">
                  <Avatar name={tx.student?.full_name} src={tx.student?.profile_image} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-body-sm font-medium text-neutral-900 dark:text-slate-100 truncate">{tx.student?.full_name}</p>
                    <p className="text-caption text-neutral-400 dark:text-slate-500 truncate">{tx.book?.title}</p>
                  </div>
                  <Badge variant="warning">Due Today</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Overdue */}
        <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6 lg:col-span-2">
          <div className="flex items-center gap-2 mb-5">
            <AlertTriangle size={18} className="text-danger-500" />
            <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100">
              Overdue Books
            </h2>
            {(overdue?.length ?? 0) > 0 && (
              <Badge variant="danger">{overdue?.length}</Badge>
            )}
          </div>
          {!overdue?.length ? (
            <div className="text-center py-6">
              <CheckCircle size={32} className="text-success-500 mx-auto mb-2" />
              <p className="text-body-sm text-neutral-500 dark:text-slate-400">No overdue books</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-body-sm">
                <thead>
                  <tr className="border-b border-neutral-100 dark:border-slate-700">
                    <th className="text-left py-2 px-3 text-label text-neutral-500 dark:text-slate-400 font-medium">Student</th>
                    <th className="text-left py-2 px-3 text-label text-neutral-500 dark:text-slate-400 font-medium">Book</th>
                    <th className="text-left py-2 px-3 text-label text-neutral-500 dark:text-slate-400 font-medium">Due Date</th>
                    <th className="text-left py-2 px-3 text-label text-neutral-500 dark:text-slate-400 font-medium">Days Overdue</th>
                    <th className="text-left py-2 px-3 text-label text-neutral-500 dark:text-slate-400 font-medium">Est. Fine</th>
                  </tr>
                </thead>
                <tbody>
                  {overdue.map((tx: any) => {
                    const days = Math.ceil((Date.now() - new Date(tx.due_date).getTime()) / 86400000);
                    return (
                      <tr key={tx.id} className="border-b border-neutral-50 dark:border-slate-800 hover:bg-neutral-50 dark:hover:bg-slate-700/50">
                        <td className="py-2.5 px-3 text-neutral-900 dark:text-slate-100">{tx.student?.full_name}</td>
                        <td className="py-2.5 px-3 text-neutral-700 dark:text-slate-300 truncate max-w-[200px]">{tx.book?.title}</td>
                        <td className="py-2.5 px-3 text-danger-500">{new Date(tx.due_date).toLocaleDateString()}</td>
                        <td className="py-2.5 px-3">
                          <Badge variant="danger" className="animate-pulse">{days} days</Badge>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-amber-600 dark:text-amber-400">
                          ₹{days * 5}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
