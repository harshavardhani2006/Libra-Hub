import { Star, BookOpen } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';

interface RankedBook {
  title: string;
  author: string;
  cover_image: string | null;
  avg_rating: number;
  review_count: number;
}

export function RankedBooksList({
  data,
  isLoading,
}: {
  data: RankedBook[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="w-6 h-4 shrink-0" />
            <Skeleton className="w-10 h-14 rounded shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="w-12 h-4 shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-neutral-400 dark:text-slate-500 gap-2">
        <Star size={28} />
        <p className="text-body-sm">Not enough reviews yet (min 3 per book)</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((book, i) => (
        <div key={i} className="flex items-center gap-3 py-1">
          {/* Rank */}
          <span className={`w-6 text-center text-body-sm font-bold shrink-0 ${
            i === 0 ? 'text-amber-500' : i === 1 ? 'text-neutral-400' : i === 2 ? 'text-amber-700' : 'text-neutral-300 dark:text-slate-600'
          }`}>
            #{i + 1}
          </span>

          {/* Cover */}
          <div className="w-10 h-14 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden shrink-0">
            {book.cover_image ? (
              <img src={book.cover_image} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <BookOpen size={14} className="text-neutral-300 dark:text-slate-500" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="text-body-sm font-medium text-neutral-900 dark:text-slate-100 truncate">
              {book.title}
            </p>
            <p className="text-caption text-neutral-500 dark:text-slate-400 truncate">
              {book.author}
            </p>
          </div>

          {/* Rating */}
          <div className="flex items-center gap-1 shrink-0">
            <Star size={12} className="fill-amber-400 text-amber-400" />
            <span className="text-body-sm font-semibold text-neutral-900 dark:text-slate-100">
              {Number(book.avg_rating).toFixed(1)}
            </span>
            <span className="text-caption text-neutral-400 dark:text-slate-500">
              ({book.review_count})
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
