import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen, Users, CheckCircle, Clock, Bookmark, AlertCircle, Library, TrendingUp,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { StatCardSkeleton } from '@/components/ui/Skeleton';
import { useCountUp } from '@/hooks/useCountUp';
import { BorrowingTrendChart } from '@/features/librarian/analytics/charts/BorrowingTrendChart';
import { CategoryDistributionChart } from '@/features/librarian/analytics/charts/CategoryDistributionChart';
import { MostBorrowedChart } from '@/features/librarian/analytics/charts/MostBorrowedChart';
import { RankedBooksList } from '@/features/librarian/analytics/RankedBooksList';
import { ActiveStudentsList } from '@/features/librarian/analytics/ActiveStudentsList';
import { OverdueBooksTable } from '@/features/librarian/analytics/OverdueBooksTable';

// ─── Period helpers ───────────────────────────────────────────────────────────

type Period = '7d' | '30d' | '3m' | '6m' | '12m' | 'all';

const PERIOD_OPTIONS: { label: string; value: Period }[] = [
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'Last 3 months', value: '3m' },
  { label: 'Last 6 months', value: '6m' },
  { label: 'Last 12 months', value: '12m' },
  { label: 'All time', value: 'all' },
];

function sinceDate(period: Period): string | null {
  if (period === 'all') return null;
  const d = new Date();
  if (period === '7d') d.setDate(d.getDate() - 7);
  else if (period === '30d') d.setDate(d.getDate() - 30);
  else if (period === '3m') d.setMonth(d.getMonth() - 3);
  else if (period === '6m') d.setMonth(d.getMonth() - 6);
  else if (period === '12m') d.setMonth(d.getMonth() - 12);
  return d.toISOString();
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  icon, label, value, color, isLoading,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
  isLoading: boolean;
}) {
  const animated = useCountUp(value, 600, true);
  if (isLoading) return <StatCardSkeleton />;
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-5">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}>
        {icon}
      </div>
      <p className="font-display font-bold text-3xl text-neutral-900 dark:text-slate-100 mb-1 tabular-nums">
        {animated}
      </p>
      <p className="text-body-sm text-neutral-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

// ─── Chart panel wrapper ──────────────────────────────────────────────────────

function ChartPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6">
      <h2 className="font-display font-semibold text-heading-sm text-neutral-900 dark:text-slate-100 mb-5">
        {title}
      </h2>
      {children}
    </div>
  );
}

// ─── Data fetchers ────────────────────────────────────────────────────────────

async function fetchStats() {
  const [books, students, borrowed, pending, reserved, overdue] = await Promise.all([
    supabase.from('books').select('id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('borrow_transactions').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('borrow_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('reservations').select('id', { count: 'exact', head: true }).in('status', ['waiting', 'available']),
    supabase.from('borrow_transactions').select('id', { count: 'exact', head: true }).eq('status', 'overdue'),
  ]);

  // available copies sum
  const { data: avail } = await supabase.from('books').select('available_copies');
  const totalAvailable = (avail ?? []).reduce((s: number, b: any) => s + (b.available_copies ?? 0), 0);

  return {
    totalBooks: books.count ?? 0,
    totalStudents: students.count ?? 0,
    totalAvailable,
    borrowed: borrowed.count ?? 0,
    pending: pending.count ?? 0,
    reserved: reserved.count ?? 0,
    overdue: overdue.count ?? 0,
  };
}

async function fetchBorrowingTrend(since: string | null) {
  let q = supabase
    .from('borrow_transactions')
    .select('borrow_date');
  if (since) q = q.gte('borrow_date', since);
  const { data } = await q;
  if (!data?.length) return [];

  // Group by month
  const map = new Map<string, number>();
  for (const tx of data) {
    const d = new Date(tx.borrow_date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, count]) => ({
      period: period.replace(/(\d{4})-(\d{2})/, (_, y, m) => {
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        return `${months[parseInt(m) - 1]} ${y}`;
      }),
      count,
    }));
}

async function fetchCategoryDistribution(since: string | null) {
  let q = supabase
    .from('borrow_transactions')
    .select('book:books(category)');
  if (since) q = q.gte('borrow_date', since);
  const { data } = await q;
  if (!data?.length) return [];

  const map = new Map<string, number>();
  for (const tx of data) {
    const cat = (tx.book as any)?.category ?? 'Unknown';
    map.set(cat, (map.get(cat) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .sort(([, a], [, b]) => b - a)
    .map(([category, count]) => ({ category, count }));
}

async function fetchMostBorrowed(since: string | null) {
  let q = supabase
    .from('borrow_transactions')
    .select('book:books(id, title)');
  if (since) q = q.gte('borrow_date', since);
  const { data } = await q;
  if (!data?.length) return [];

  const map = new Map<string, { title: string; borrows: number }>();
  for (const tx of data) {
    const book = tx.book as any;
    if (!book?.id) continue;
    const existing = map.get(book.id);
    map.set(book.id, { title: book.title, borrows: (existing?.borrows ?? 0) + 1 });
  }
  return Array.from(map.values())
    .sort((a, b) => b.borrows - a.borrows)
    .slice(0, 10);
}

async function fetchHighestRated() {
  const { data } = await supabase
    .from('book_reviews')
    .select('book_id, rating, book:books(title, author, cover_image)');
  if (!data?.length) return [];

  const map = new Map<string, { title: string; author: string; cover_image: string | null; total: number; count: number }>();
  for (const r of data) {
    const book = r.book as any;
    if (!book?.title) continue;
    const existing = map.get(r.book_id);
    map.set(r.book_id, {
      title: book.title,
      author: book.author,
      cover_image: book.cover_image,
      total: (existing?.total ?? 0) + r.rating,
      count: (existing?.count ?? 0) + 1,
    });
  }
  return Array.from(map.entries())
    .filter(([, v]) => v.count >= 3)
    .map(([, v]) => ({ ...v, avg_rating: v.total / v.count, review_count: v.count }))
    .sort((a, b) => b.avg_rating - a.avg_rating)
    .slice(0, 10);
}

async function fetchActiveStudents(since: string | null) {
  let q = supabase
    .from('borrow_transactions')
    .select('student_id, student:profiles(full_name, profile_image, department)');
  if (since) q = q.gte('borrow_date', since);
  const { data } = await q;
  if (!data?.length) return [];

  const map = new Map<string, { full_name: string; profile_image: string | null; department: string | null; total_borrows: number }>();
  for (const tx of data) {
    const s = tx.student as any;
    if (!s?.full_name) continue;
    const existing = map.get(tx.student_id);
    map.set(tx.student_id, {
      full_name: s.full_name,
      profile_image: s.profile_image,
      department: s.department,
      total_borrows: (existing?.total_borrows ?? 0) + 1,
    });
  }
  return Array.from(map.values())
    .sort((a, b) => b.total_borrows - a.total_borrows)
    .slice(0, 10);
}

async function fetchOverdueBooks() {
  const { data } = await supabase
    .from('borrow_transactions')
    .select('due_date, student:profiles(full_name), book:books(title)')
    .eq('status', 'overdue')
    .order('due_date', { ascending: true });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (data ?? []).map((tx: any) => {
    const due = new Date(tx.due_date);
    due.setHours(0, 0, 0, 0);
    const days = Math.max(0, Math.round((today.getTime() - due.getTime()) / 86400000));
    return {
      full_name: tx.student?.full_name ?? '—',
      title: tx.book?.title ?? '—',
      due_date: tx.due_date,
      days_overdue: days,
    };
  });
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>('30d');
  const since = sinceDate(period);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['analytics-stats'],
    queryFn: fetchStats,
  });

  const { data: trendData = [], isLoading: trendLoading } = useQuery({
    queryKey: ['analytics-trend', period],
    queryFn: () => fetchBorrowingTrend(since),
  });

  const { data: catData = [], isLoading: catLoading } = useQuery({
    queryKey: ['analytics-category', period],
    queryFn: () => fetchCategoryDistribution(since),
  });

  const { data: borrowedData = [], isLoading: borrowedLoading } = useQuery({
    queryKey: ['analytics-most-borrowed', period],
    queryFn: () => fetchMostBorrowed(since),
  });

  const { data: ratedData = [], isLoading: ratedLoading } = useQuery({
    queryKey: ['analytics-highest-rated'],
    queryFn: fetchHighestRated,
  });

  const { data: studentsData = [], isLoading: studentsLoading } = useQuery({
    queryKey: ['analytics-active-students', period],
    queryFn: () => fetchActiveStudents(since),
  });

  const { data: overdueData = [], isLoading: overdueLoading } = useQuery({
    queryKey: ['analytics-overdue'],
    queryFn: fetchOverdueBooks,
  });

  const STAT_CARDS = [
    { label: 'Total Books',          value: stats?.totalBooks    ?? 0, icon: <BookOpen  size={18} className="text-primary-600 dark:text-primary-400" />, color: 'bg-primary-50 dark:bg-slate-700' },
    { label: 'Total Students',        value: stats?.totalStudents ?? 0, icon: <Users     size={18} className="text-violet-600 dark:text-violet-400" />,  color: 'bg-violet-50 dark:bg-slate-700' },
    { label: 'Available Copies',      value: stats?.totalAvailable ?? 0, icon: <Library  size={18} className="text-green-600 dark:text-green-400" />,   color: 'bg-green-50 dark:bg-slate-700' },
    { label: 'Active Borrowings',     value: stats?.borrowed      ?? 0, icon: <CheckCircle size={18} className="text-blue-600 dark:text-blue-400" />,   color: 'bg-blue-50 dark:bg-slate-700' },
    { label: 'Pending Requests',      value: stats?.pending       ?? 0, icon: <Clock     size={18} className="text-amber-600 dark:text-amber-400" />,   color: 'bg-amber-50 dark:bg-slate-700' },
    { label: 'Active Reservations',   value: stats?.reserved      ?? 0, icon: <Bookmark  size={18} className="text-indigo-600 dark:text-indigo-400" />, color: 'bg-indigo-50 dark:bg-slate-700' },
    { label: 'Overdue Books',         value: stats?.overdue       ?? 0, icon: <AlertCircle size={18} className="text-danger-600 dark:text-red-400" />,  color: 'bg-red-50 dark:bg-slate-700' },
    { label: 'Total Transactions',    value: (stats?.borrowed ?? 0) + (stats?.overdue ?? 0), icon: <TrendingUp size={18} className="text-teal-600 dark:text-teal-400" />, color: 'bg-teal-50 dark:bg-slate-700' },
  ];

  return (
    <div className="page-enter space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
            Analytics
          </h1>
          <p className="text-body-md text-neutral-500 dark:text-slate-400 mt-1">
            Library performance overview
          </p>
        </div>

        {/* Period filter */}
        <select
          value={period}
          onChange={e => setPeriod(e.target.value as Period)}
          className="h-10 px-3 pr-8 rounded-lg border border-neutral-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-body-md text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-400"
        >
          {PERIOD_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* ── 8 Stat Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-4 gap-4">
        {statsLoading
          ? Array.from({ length: 8 }).map((_, i) => <StatCardSkeleton key={i} />)
          : STAT_CARDS.map(card => (
              <StatCard
                key={card.label}
                icon={card.icon}
                label={card.label}
                value={card.value}
                color={card.color}
                isLoading={statsLoading}
              />
            ))}
      </div>

      {/* ── Row 2: Trend + Category ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3">
          <ChartPanel title="Borrowing Trend">
            <BorrowingTrendChart data={trendData} isLoading={trendLoading} />
          </ChartPanel>
        </div>
        <div className="lg:col-span-2">
          <ChartPanel title="Category Distribution">
            <CategoryDistributionChart data={catData} isLoading={catLoading} />
          </ChartPanel>
        </div>
      </div>

      {/* ── Row 3: Most Borrowed + Highest Rated ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartPanel title="Most Borrowed Books">
          <MostBorrowedChart data={borrowedData} isLoading={borrowedLoading} />
        </ChartPanel>
        <ChartPanel title="Highest Rated Books">
          <RankedBooksList data={ratedData} isLoading={ratedLoading} />
        </ChartPanel>
      </div>

      {/* ── Row 4: Active Students + Overdue ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartPanel title="Most Active Students">
          <ActiveStudentsList data={studentsData} isLoading={studentsLoading} />
        </ChartPanel>
        <ChartPanel title="Overdue Books">
          <OverdueBooksTable data={overdueData} isLoading={overdueLoading} />
        </ChartPanel>
      </div>
    </div>
  );
}
