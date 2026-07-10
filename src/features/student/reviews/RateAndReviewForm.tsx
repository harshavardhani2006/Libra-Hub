import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star, Send, CheckCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

interface RateAndReviewFormProps {
  bookId: string;
}

// ─── Check if student has a returned transaction for this book ────────────────

async function fetchExistingReview(userId: string, bookId: string) {
  const [txRes, reviewRes] = await Promise.all([
    supabase
      .from('borrow_transactions')
      .select('id')
      .eq('student_id', userId)
      .eq('book_id', bookId)
      .eq('status', 'returned')
      .limit(1)
      .maybeSingle(),
    supabase
      .from('book_reviews')
      .select('*')
      .eq('student_id', userId)
      .eq('book_id', bookId)
      .maybeSingle(),
  ]);
  return {
    hasReturned: !!txRes.data,
    existingReview: reviewRes.data,
  };
}

// ─── Interactive star selector ────────────────────────────────────────────────

function StarSelector({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(star => {
        const filled = star <= (hovered || value);
        return (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} star${star !== 1 ? 's' : ''}`}
            className="transition-transform hover:scale-110 focus:outline-none"
          >
            <Star
              size={28}
              className={`transition-colors ${
                filled
                  ? 'text-amber-400 fill-amber-400'
                  : 'text-neutral-300 dark:text-slate-600'
              }`}
            />
          </button>
        );
      })}
      {value > 0 && (
        <span className="ml-2 text-body-sm font-medium text-neutral-600 dark:text-slate-300">
          {['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'][value]}
        </span>
      )}
    </div>
  );
}

// ─── Main form ────────────────────────────────────────────────────────────────

export function RateAndReviewForm({ bookId }: RateAndReviewFormProps) {
  const { user } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();
  const queryClient = useQueryClient();

  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['review-eligibility', user?.id, bookId],
    queryFn: () => fetchExistingReview(user!.id, bookId),
    enabled: !!user && !!bookId,
  });

  // Pre-fill if editing an existing review
  useEffect(() => {
    if (data?.existingReview) {
      setRating(data.existingReview.rating);
      setReviewText(data.existingReview.review_text ?? '');
    }
  }, [data?.existingReview]);

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Not authenticated');
      if (rating === 0) throw new Error('Please select a rating');
      if (reviewText.trim().length < 10) throw new Error('Review must be at least 10 characters');

      // Upsert review
      const { error: reviewError } = await supabase
        .from('book_reviews')
        .upsert(
          { student_id: user.id, book_id: bookId, rating, review_text: reviewText.trim() },
          { onConflict: 'student_id,book_id' }
        );
      if (reviewError) throw reviewError;

      // Update reading_history
      await supabase
        .from('reading_history')
        .update({ rating_given: rating, review_given: true })
        .eq('student_id', user.id)
        .eq('book_id', bookId);

      // Check first_review badge
      await supabase.rpc('check_and_award_badges', { p_student_id: user.id });
    },
    onSuccess: () => {
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ['book-reviews', bookId] });
      queryClient.invalidateQueries({ queryKey: ['review-eligibility', user?.id, bookId] });
      queryClient.invalidateQueries({ queryKey: ['badges', user?.id] });
      toastSuccess('Review submitted! Thank you for your feedback.');
    },
    onError: (err: Error) => toastError(err.message),
  });

  if (!user || isLoading) return null;
  if (!data?.hasReturned) return null;

  const isEditing = !!data?.existingReview;
  const MAX = 1000;
  const remaining = MAX - reviewText.length;

  if (submitted) {
    return (
      <div className="flex items-center gap-3 p-5 bg-success-50 dark:bg-green-900/20 rounded-xl border border-success-200 dark:border-green-800">
        <CheckCircle size={22} className="text-success-500 shrink-0" />
        <div>
          <p className="font-semibold text-body-md text-success-700 dark:text-success-400">
            Review submitted!
          </p>
          <p className="text-body-sm text-success-600 dark:text-success-500">
            Thank you for sharing your thoughts.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-slate-700 p-5 bg-neutral-50 dark:bg-slate-800/50 space-y-4">
      <div>
        <h3 className="font-display font-semibold text-heading-sm text-neutral-900 dark:text-slate-100 mb-0.5">
          {isEditing ? 'Edit Your Review' : 'Rate & Review'}
        </h3>
        <p className="text-body-sm text-neutral-500 dark:text-slate-400">
          Share your thoughts with other readers.
        </p>
      </div>

      {/* Stars */}
      <StarSelector value={rating} onChange={setRating} />

      {/* Text area */}
      <div className="relative">
        <textarea
          value={reviewText}
          onChange={e => setReviewText(e.target.value.slice(0, MAX))}
          rows={4}
          placeholder="Write your review here (min 10 characters)…"
          className="w-full px-3 py-2.5 text-body-md bg-white dark:bg-slate-800 border border-neutral-200 dark:border-slate-600 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500"
        />
        <span
          className={`absolute bottom-2.5 right-3 text-caption ${
            remaining < 50 ? 'text-warning-500' : 'text-neutral-400 dark:text-slate-500'
          }`}
        >
          {remaining}
        </span>
      </div>

      <Button
        variant="primary"
        onClick={() => submitMutation.mutate()}
        disabled={submitMutation.isPending || rating === 0 || reviewText.trim().length < 10}
        className="w-full justify-center"
      >
        {submitMutation.isPending ? (
          <><Spinner size="sm" /> Submitting…</>
        ) : (
          <><Send size={15} /> {isEditing ? 'Update Review' : 'Submit Review'}</>
        )}
      </Button>
    </div>
  );
}
