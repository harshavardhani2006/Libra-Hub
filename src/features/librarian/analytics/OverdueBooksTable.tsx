import { AlertCircle, IndianRupee } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { TableRowSkeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/dateUtils';

interface OverdueBook {
  full_name: string;
  title: string;
  due_date: string;
  days_overdue: number;
}

export function OverdueBooksTable({
  data,
  isLoading,
}: {
  data: OverdueBook[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-neutral-100 dark:border-slate-700">
              {['Student', 'Book', 'Due Date', 'Days Overdue', 'Est. Fine'].map(h => (
                <th key={h} className="pb-3 text-caption text-neutral-500 dark:text-slate-400 font-medium">
                  <Skeleton className="h-3 w-16" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 4 }).map((_, i) => (
              <TableRowSkeleton key={i} cols={5} />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-success-500 gap-2">
        <AlertCircle size={28} className="text-neutral-300 dark:text-slate-600" />
        <p className="text-body-sm text-neutral-500 dark:text-slate-400">No overdue books — great job! 🎉</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-neutral-100 dark:border-slate-700">
            {['Student', 'Book', 'Due Date', 'Days Overdue', 'Est. Fine'].map(h => (
              <th key={h} className="pb-3 pr-4 text-caption text-neutral-500 dark:text-slate-400 font-medium uppercase tracking-wide whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-50 dark:divide-slate-800">
          {data.map((row, i) => {
            const fine = row.days_overdue * 5;
            return (
              <tr key={i} className="hover:bg-red-50/30 dark:hover:bg-red-900/10 transition-colors">
                <td className="py-2.5 pr-4 text-body-sm text-neutral-900 dark:text-slate-100 whitespace-nowrap">
                  {row.full_name}
                </td>
                <td className="py-2.5 pr-4 text-body-sm text-neutral-700 dark:text-slate-200 max-w-[160px] truncate">
                  {row.title}
                </td>
                <td className="py-2.5 pr-4 text-body-sm text-neutral-500 dark:text-slate-400 whitespace-nowrap">
                  {formatDate(row.due_date)}
                </td>
                <td className="py-2.5 pr-4">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-caption font-semibold bg-danger-100 dark:bg-red-900/30 text-danger-700 dark:text-red-400">
                    <AlertCircle size={10} />
                    {row.days_overdue}d
                  </span>
                </td>
                <td className="py-2.5">
                  <span className="inline-flex items-center gap-0.5 font-semibold text-body-sm text-amber-600 dark:text-amber-400">
                    <IndianRupee size={13} />
                    {fine}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
