import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { StarRating } from '@/components/ui/StarRating';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { relativeTime } from '@/lib/dateUtils';
import { RateAndReviewForm } from '@/features/student/reviews/RateAndReviewForm';
import { profilePicUrl } from '@/lib/storageUrl';
import type { BookReview, Profile } from '@/types/database.types';

interface ReviewsListProps {
  bookId: string;
}

async function fetchReviews(bookId: string) {
  const { data, error } = await supabase
    .from('book_reviews')
    .select('*, student:profiles(full_name, profile_image)')
    .eq('book_id', bookId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as (BookReview & { student?: Profile })[];
}

export function ReviewsList({ bookId }: ReviewsListProps) {
  const { user, profile } = useAuth();

  const { data: reviews, isLoading } = useQuery({
    queryKey: ['book-reviews', bookId],
    queryFn: () => fetchReviews(bookId),
  });

  const avgRating =
    reviews && reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0;

  return (
    <div className="space-y-6">
      {/* Average rating summary */}
      {reviews && reviews.length > 0 && (
        <div className="flex items-center gap-4 p-4 bg-neutral-50 dark:bg-slate-800 rounded-xl">
          <div className="text-center">
            <p className="font-display font-bold text-4xl text-neutral-900 dark:text-slate-100">
              {avgRating.toFixed(1)}
            </p>
            <StarRating value={avgRating} size={16} className="mt-1" />
          </div>
          <div className="text-body-sm text-neutral-500 dark:text-slate-400">
            <p className="font-medium text-neutral-700 dark:text-slate-200">
              {reviews.length} review{reviews.length !== 1 ? 's' : ''}
            </p>
            <p>Based on verified borrows</p>
          </div>
        </div>
      )}

      {/* Rate & review form (students only, post-return) */}
      {user && profile?.role === 'student' && (
        <RateAndReviewForm bookId={bookId} />
      )}

      {/* Reviews list */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="w-9 h-9 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : reviews?.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-body-md text-neutral-500 dark:text-slate-400">
            No reviews yet.{user && profile?.role === 'student' ? ' Be the first after returning the book!' : ''}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {reviews?.map(r => (
            <div
              key={r.id}
              className="flex gap-4 pb-5 border-b border-neutral-100 dark:border-slate-700 last:border-0"
            >
              {/* Avatar */}
              <div className="w-9 h-9 rounded-full bg-primary-100 dark:bg-slate-600 flex items-center justify-center text-primary-600 dark:text-primary-400 font-semibold text-sm shrink-0 overflow-hidden">
                {r.student?.profile_image ? (
                  <img src={profilePicUrl(r.student.profile_image, 80)} alt="" width={36} height={36} className="w-full h-full object-cover" loading="lazy" />
                ) : (
                  r.student?.full_name?.charAt(0) ?? '?'
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className="font-medium text-body-sm text-neutral-900 dark:text-slate-100">
                    {r.student?.full_name ?? 'Anonymous'}
                  </span>
                  <StarRating value={r.rating} size={12} />
                  <span className="text-caption text-neutral-400 dark:text-slate-500 ml-auto">
                    {relativeTime(r.created_at)}
                  </span>
                </div>
                {r.review_text && (
                  <p className="text-body-sm text-neutral-700 dark:text-slate-300 leading-relaxed">
                    {r.review_text}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
