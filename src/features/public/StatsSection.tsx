import { BookOpen, Users, TrendingUp, CheckCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useCountUp } from '@/hooks/useCountUp';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';

async function fetchStats() {
  const [books, students, borrowed, available] = await Promise.all([
    supabase.from('books').select('id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('borrow_transactions').select('id', { count: 'exact', head: true }),
    supabase.from('books').select('available_copies').then(r =>
      r.data?.reduce((sum, b) => sum + (b.available_copies ?? 0), 0) ?? 0
    ),
  ]);
  return {
    books: books.count ?? 0,
    students: students.count ?? 0,
    borrowed: borrowed.count ?? 0,
    available: typeof available === 'number' ? available : 0,
  };
}

function StatItem({ icon, value, label, start }: { icon: React.ReactNode; value: number; label: string; start: boolean }) {
  const displayed = useCountUp(value, 600, start);
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-slate-700 flex items-center justify-center text-primary-600 dark:text-primary-400">
        {icon}
      </div>
      <p className="font-display font-bold text-4xl text-neutral-900 dark:text-slate-100">{displayed.toLocaleString()}</p>
      <p className="text-body-md text-neutral-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

export function StatsSection() {
  const { ref, isVisible } = useIntersectionObserver();
  const { data } = useQuery({ queryKey: ['landing-stats'], queryFn: fetchStats, staleTime: 300_000 });

  return (
    <section ref={ref} className="py-16 bg-white dark:bg-dark-surface border-y border-neutral-100 dark:border-slate-700">
      <div className="max-w-5xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <StatItem icon={<BookOpen size={22} />} value={data?.books ?? 0} label="Total Books" start={isVisible} />
          <StatItem icon={<Users size={22} />} value={data?.students ?? 0} label="Registered Students" start={isVisible} />
          <StatItem icon={<TrendingUp size={22} />} value={data?.borrowed ?? 0} label="Total Borrowed" start={isVisible} />
          <StatItem icon={<CheckCircle size={22} />} value={data?.available ?? 0} label="Available Now" start={isVisible} />
        </div>
      </div>
    </section>
  );
}
