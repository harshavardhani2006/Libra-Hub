import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Eye } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { TableRowSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import type { Profile } from '@/types/database.types';

const PAGE_SIZE = 20;

type FilterType = 'all' | 'active' | 'overdue';

async function fetchStudents(q: string, filter: FilterType, page: number) {
  let query = supabase
    .from('profiles')
    .select('*', { count: 'exact' })
    .eq('role', 'student');

  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%`);
  query = query
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const { data, count } = await query;

  // Enrich with borrow stats
  const enriched = await Promise.all(
    (data ?? []).map(async (student: Profile) => {
      const [active, overdue, total] = await Promise.all([
        supabase.from('borrow_transactions').select('id', { count: 'exact', head: true })
          .eq('student_id', student.id).in('status', ['active', 'renewal_requested', 'return_requested']),
        supabase.from('borrow_transactions').select('id', { count: 'exact', head: true })
          .eq('student_id', student.id).eq('status', 'overdue'),
        supabase.from('borrow_transactions').select('id', { count: 'exact', head: true })
          .eq('student_id', student.id),
      ]);
      return {
        ...student,
        activeBorrows: active.count ?? 0,
        overdueBooks: overdue.count ?? 0,
        totalBorrows: total.count ?? 0,
      };
    })
  );

  const filtered = enriched.filter(s => {
    if (filter === 'active') return s.activeBorrows > 0;
    if (filter === 'overdue') return s.overdueBooks > 0;
    return true;
  });

  return { data: filtered, count: count ?? 0 };
}

async function fetchStudentHistory(studentId: string) {
  const { data } = await supabase
    .from('borrow_transactions')
    .select('*, book:books(title, author, cover_image)')
    .eq('student_id', studentId)
    .order('borrow_date', { ascending: false })
    .limit(20);
  return data ?? [];
}

const STATUS_BADGE: Record<string, { label: string; variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }> = {
  active:              { label: 'Active',           variant: 'success' },
  returned:            { label: 'Returned',         variant: 'neutral' },
  overdue:             { label: 'Overdue',          variant: 'danger'  },
  renewal_requested:   { label: 'Renewal Req.',     variant: 'info'    },
  return_requested:    { label: 'Return Req.',      variant: 'info'    },
};

export default function StudentsPage() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState<(Profile & { activeBorrows: number; overdueBooks: number; totalBorrows: number }) | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['librarian-students', q, filter, page],
    queryFn: () => fetchStudents(q, filter, page),
    staleTime: 30_000,
  });

  const { data: history } = useQuery({
    queryKey: ['student-history', selectedStudent?.id],
    queryFn: () => fetchStudentHistory(selectedStudent!.id),
    enabled: !!selectedStudent,
  });

  const totalPages = Math.ceil((data?.count ?? 0) / PAGE_SIZE);

  const FILTERS: { key: FilterType; label: string }[] = [
    { key: 'all',     label: 'All Students' },
    { key: 'active',  label: 'Has Active Borrows' },
    { key: 'overdue', label: 'Has Overdue Books' },
  ];

  return (
    <div className="page-enter">
      <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-6">
        Students
      </h1>

      {/* Search + filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
          <input
            value={q}
            onChange={e => { setQ(e.target.value); setPage(1); }}
            placeholder="Search by name or email..."
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-neutral-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-body-md text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-primary-500"
          />
        </div>
        <div className="flex gap-2">
          {FILTERS.map(f => (
            <button
              key={f.key}
              onClick={() => { setFilter(f.key); setPage(1); }}
              className={`px-4 py-2 rounded-lg text-body-sm font-medium transition-colors ${filter === f.key ? 'bg-primary-600 text-white' : 'border border-neutral-300 dark:border-slate-600 text-neutral-700 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-700'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-body-sm">
            <thead className="bg-neutral-50 dark:bg-slate-800 border-b border-neutral-100 dark:border-slate-700">
              <tr>
                {['Student', 'Email', 'Department', 'Active Borrows', 'Overdue', 'Total Borrows', 'Joined', 'Action'].map(h => (
                  <th key={h} className="text-left py-3 px-4 text-label font-medium text-neutral-500 dark:text-slate-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 6 }).map((_, i) => <TableRowSkeleton key={i} cols={8} />)
                : data?.data.length === 0
                ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center">
                      <p className="text-body-md text-neutral-500 dark:text-slate-400">No students found</p>
                    </td>
                  </tr>
                )
                : data?.data.map(student => (
                  <tr key={student.id} className="border-b border-neutral-50 dark:border-slate-800 hover:bg-neutral-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={student.full_name} src={student.profile_image} size="sm" />
                        <span className="font-medium text-neutral-900 dark:text-slate-100 whitespace-nowrap">{student.full_name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-neutral-500 dark:text-slate-400">{student.email}</td>
                    <td className="py-3 px-4 text-neutral-600 dark:text-slate-300">{student.department ?? '—'}</td>
                    <td className="py-3 px-4 text-center">
                      {student.activeBorrows > 0
                        ? <Badge variant="info">{student.activeBorrows}</Badge>
                        : <span className="text-neutral-400">0</span>
                      }
                    </td>
                    <td className="py-3 px-4 text-center">
                      {student.overdueBooks > 0
                        ? <Badge variant="danger">{student.overdueBooks}</Badge>
                        : <span className="text-neutral-400">0</span>
                      }
                    </td>
                    <td className="py-3 px-4 text-center text-neutral-700 dark:text-slate-300">{student.totalBorrows}</td>
                    <td className="py-3 px-4 text-neutral-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(student.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => setSelectedStudent(student)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-slate-600 text-body-sm text-neutral-700 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-700 transition-colors"
                      >
                        <Eye size={14} />
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex justify-center py-4 border-t border-neutral-100 dark:border-slate-700">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Student detail modal */}
      <Modal
        open={!!selectedStudent}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.full_name ?? 'Student Details'}
        size="lg"
      >
        {selectedStudent && (
          <div>
            <div className="flex items-center gap-4 mb-5 pb-5 border-b border-neutral-100 dark:border-slate-700">
              <Avatar name={selectedStudent.full_name} src={selectedStudent.profile_image} size="lg" />
              <div>
                <p className="font-semibold text-neutral-900 dark:text-slate-100">{selectedStudent.full_name}</p>
                <p className="text-body-sm text-neutral-500 dark:text-slate-400">{selectedStudent.email}</p>
                <p className="text-body-sm text-neutral-500 dark:text-slate-400">{selectedStudent.department ?? 'No department'}</p>
              </div>
              <div className="ml-auto flex gap-3 text-center">
                <div>
                  <p className="font-bold text-xl text-neutral-900 dark:text-slate-100">{selectedStudent.totalBorrows}</p>
                  <p className="text-caption text-neutral-500 dark:text-slate-400">Total</p>
                </div>
                <div>
                  <p className="font-bold text-xl text-neutral-900 dark:text-slate-100">{selectedStudent.activeBorrows}</p>
                  <p className="text-caption text-neutral-500 dark:text-slate-400">Active</p>
                </div>
                <div>
                  <p className="font-bold text-xl text-danger-500">{selectedStudent.overdueBooks}</p>
                  <p className="text-caption text-neutral-500 dark:text-slate-400">Overdue</p>
                </div>
              </div>
            </div>

            <h3 className="font-semibold text-body-md text-neutral-900 dark:text-slate-100 mb-3">Borrow History</h3>
            <div className="max-h-64 overflow-y-auto space-y-2">
              {!history?.length ? (
                <p className="text-body-sm text-neutral-500 dark:text-slate-400 py-4 text-center">No borrow history</p>
              ) : (
                history.map((tx: any) => (
                  <div key={tx.id} className="flex items-center gap-3 p-3 rounded-lg bg-neutral-50 dark:bg-slate-800">
                    <div className="w-8 h-11 rounded bg-neutral-200 dark:bg-slate-700 overflow-hidden shrink-0">
                      {tx.book?.cover_image && <img src={tx.book.cover_image} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-body-sm font-medium text-neutral-900 dark:text-slate-100 truncate">{tx.book?.title}</p>
                      <p className="text-caption text-neutral-400 dark:text-slate-500">
                        {new Date(tx.borrow_date).toLocaleDateString()} – {tx.return_date ? new Date(tx.return_date).toLocaleDateString() : 'Active'}
                      </p>
                    </div>
                    <Badge variant={STATUS_BADGE[tx.status]?.variant ?? 'neutral'}>
                      {STATUS_BADGE[tx.status]?.label ?? tx.status}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
