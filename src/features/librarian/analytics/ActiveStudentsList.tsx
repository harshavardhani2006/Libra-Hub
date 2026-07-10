import { Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';

interface ActiveStudent {
  full_name: string;
  profile_image: string | null;
  department: string | null;
  total_borrows: number;
}

export function ActiveStudentsList({
  data,
  isLoading,
}: {
  data: ActiveStudent[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="w-8 h-8 rounded-full shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="w-10 h-6 rounded-full shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-neutral-400 dark:text-slate-500 gap-2">
        <Users size={28} />
        <p className="text-body-sm">No student activity in this period</p>
      </div>
    );
  }

  const maxBorrows = data[0]?.total_borrows ?? 1;

  return (
    <div className="space-y-3">
      {data.map((student, i) => (
        <div key={i} className="flex items-center gap-3">
          {/* Avatar */}
          <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-slate-600 flex items-center justify-center text-primary-600 dark:text-primary-400 font-semibold text-sm shrink-0 overflow-hidden">
            {student.profile_image ? (
              <img src={student.profile_image} alt="" className="w-full h-full object-cover" />
            ) : (
              student.full_name.charAt(0).toUpperCase()
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-0.5">
              <p className="text-body-sm font-medium text-neutral-900 dark:text-slate-100 truncate">
                {student.full_name}
              </p>
              <span className="text-caption font-semibold text-primary-600 dark:text-primary-400 shrink-0 ml-2">
                {student.total_borrows}
              </span>
            </div>
            {/* Progress bar */}
            <div className="h-1.5 bg-neutral-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-500 dark:bg-primary-400 rounded-full transition-all duration-500"
                style={{ width: `${(student.total_borrows / maxBorrows) * 100}%` }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
