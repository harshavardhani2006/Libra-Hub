import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Eye, BookOpen, ChevronRight, Clock, CheckCircle, Loader2, Heart } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useBookActionState } from '@/hooks/useBookActionState';
import { useBookFavorite } from '@/hooks/useBookFavorite';
import { useBookLike } from '@/hooks/useBookLike';
import { checkBorrowEligibility } from '@/hooks/useBorrowEligibility';
import { useToast } from '@/components/ui/Toast';
import { Badge } from '@/components/ui/Badge';
import { StarRating } from '@/components/ui/StarRating';
import { BookCard } from '@/components/BookCard';
import { Skeleton } from '@/components/ui/Skeleton';
import { BorrowConfirmModal } from '@/features/student/modals/BorrowConfirmModal';
import { ReserveConfirmModal } from '@/features/student/modals/ReserveConfirmModal';
import { ReviewsList } from '@/features/student/reviews/ReviewsList';
import { bookCoverUrl } from '@/lib/storageUrl';
import type { Book } from '@/types/database.types';

const TABS = ['Summary', 'Reviews', 'Statistics'] as const;
type TabType = (typeof TABS)[number];

function getAvailBadge(n: number) {
  if (n === 0) return { label: 'Out of Stock', variant: 'danger' as const };
  if (n <= 2) return { label: 'Low Stock', variant: 'warning' as const };
  return { label: 'Available', variant: 'success' as const };
}

// ─── Action Button ──────────────────────────────────────────────────────────

interface ActionButtonProps {
  bookId: string;
  availableCopies: number;
  book: Book;
  className?: string;
}

function ActionButton({ bookId, availableCopies, book, className = '' }: ActionButtonProps) {
  const { user } = useAuth();
  const { error: toastError } = useToast();
  const queryClient = useQueryClient();
  const actionState = useBookActionState(bookId, availableCopies);
  const [borrowOpen, setBorrowOpen] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleBorrowClick = async () => {
    if (!user) return;
    setChecking(true);
    try {
      const eligibility = await checkBorrowEligibility(user.id, bookId);
      if (!eligibility.eligible) {
        toastError(eligibility.message);
        return;
      }
      setBorrowOpen(true);
    } finally {
      setChecking(false);
    }
  };

  const handleModalClose = () => {
    setBorrowOpen(false);
    setReserveOpen(false);
    queryClient.invalidateQueries({ queryKey: ['book-action-state', bookId] });
  };

  const { state, queuePosition } = actionState;

  if (state === 'unauthenticated') {
    return (
      <Link
        to="/login"
        className={`inline-flex items-center justify-center h-11 px-6 rounded-lg font-medium text-body-md bg-primary-600 hover:bg-primary-500 text-white transition-all ${className}`}
      >
        Sign in to Borrow
      </Link>
    );
  }

  if (state === 'loading') {
    return (
      <button
        disabled
        className={`h-11 px-6 rounded-lg font-medium text-body-md bg-neutral-100 dark:bg-slate-700 text-neutral-400 flex items-center gap-2 ${className}`}
      >
        <Loader2 size={16} className="animate-spin" />
        Loading…
      </button>
    );
  }

  if (state === 'borrowed') {
    return (
      <button
        disabled
        className={`h-11 px-6 rounded-lg font-medium text-body-md bg-success-50 dark:bg-green-900/30 text-success-700 dark:text-success-400 border border-success-200 dark:border-green-700 flex items-center gap-2 ${className}`}
      >
        <CheckCircle size={16} />
        Currently Borrowing
      </button>
    );
  }

  if (state === 'pending') {
    return (
      <button
        disabled
        className={`h-11 px-6 rounded-lg font-medium text-body-md bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-700 flex items-center gap-2 ${className}`}
      >
        <Clock size={16} className="animate-pulse" />
        Request Pending…
      </button>
    );
  }

  if (state === 'reserved') {
    return (
      <button
        disabled
        className={`h-11 px-6 rounded-lg font-medium text-body-md bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400 border border-violet-200 dark:border-violet-700 flex items-center gap-2 ${className}`}
      >
        <Bookmark size={16} className="fill-violet-500" />
        Reserved — #{queuePosition} in queue
      </button>
    );
  }

  // state === 'borrow' or 'reserve'
  const isBorrow = state === 'borrow';
  return (
    <>
      <button
        onClick={isBorrow ? handleBorrowClick : () => setReserveOpen(true)}
        disabled={checking}
        className={`h-11 px-6 rounded-lg font-medium text-body-md transition-all active:scale-[0.97] flex items-center gap-2
          ${isBorrow
            ? 'bg-primary-600 hover:bg-primary-500 text-white'
            : 'border border-primary-600 text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-800'}
          ${checking ? 'opacity-60 cursor-wait' : ''}
          ${className}`}
      >
        {checking && <Loader2 size={16} className="animate-spin" />}
        {isBorrow ? 'Request Borrow' : 'Reserve Book'}
      </button>

      <BorrowConfirmModal
        isOpen={borrowOpen}
        onClose={handleModalClose}
        book={book}
      />
      <ReserveConfirmModal
        isOpen={reserveOpen}
        onClose={handleModalClose}
        book={book}
      />
    </>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [tab, setTab] = useState<TabType>('Summary');
  const [viewsCount, setViewsCount] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // Fetch book
  const { data: book, isLoading } = useQuery({
    queryKey: ['book', id],
    queryFn: async () => {
      const { data } = await supabase.from('books').select('*').eq('id', id!).single();
      return data as Book;
    },
    enabled: !!id,
  });

  // Fetch reviews count for tab label
  const { data: reviewsCount } = useQuery({
    queryKey: ['book-reviews-count', id],
    queryFn: async () => {
      const { count } = await supabase
        .from('book_reviews')
        .select('id', { count: 'exact', head: true })
        .eq('book_id', id!);
      return count ?? 0;
    },
    enabled: !!id,
  });

  // Fetch related books
  const { data: related } = useQuery({
    queryKey: ['related-books', id, book?.category],
    queryFn: async () => {
      const { data } = await supabase
        .from('books')
        .select('*')
        .eq('category', book!.category)
        .neq('id', id!)
        .limit(4);
      return data ?? [];
    },
    enabled: !!book,
  });

  // Favorite hook (Heart button)
  const { isFavorited, toggleFavorite } = useBookFavorite(id ?? '');

  // Like count for Statistics tab
  const { likeCount } = useBookLike(id ?? '');

  // Action state for bookmark (reserve) button
  const bookmarkActionState = useBookActionState(id ?? '', book?.available_copies ?? 0);
  const [reserveOpen, setReserveOpen] = useState(false);
  const queryClient = useQueryClient();

  // Views count
  useEffect(() => {
    if (!id) return;
    supabase
      .from('book_views')
      .select('id', { count: 'exact', head: true })
      .eq('book_id', id)
      .then(({ count }) => setViewsCount(count ?? 0));
  }, [id]);

  // Record view on mount
  useEffect(() => {
    if (!user || !id) return;
    supabase.from('book_views').insert({ student_id: user.id, book_id: id }).then(() => {
      setViewsCount(v => v + 1);
    });
  }, [user, id]);

  const avail = book ? getAvailBadge(book.available_copies) : null;

  return (
    <div className="page-enter pb-20 lg:pb-0">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-body-sm text-neutral-500 dark:text-slate-400 mb-6">
        <Link to="/student/dashboard" className="hover:text-primary-600 dark:hover:text-primary-400">
          Home
        </Link>
        <ChevronRight size={14} />
        <Link to="/student/browse" className="hover:text-primary-600 dark:hover:text-primary-400">
          Browse
        </Link>
        <ChevronRight size={14} />
        <span className="text-neutral-700 dark:text-slate-200 truncate max-w-[200px]">
          {book?.title}
        </span>
      </nav>

      {isLoading ? (
        <div className="flex flex-col lg:flex-row gap-8">
          <Skeleton className="w-full lg:w-[260px] h-[380px] shrink-0 rounded-xl" />
          <div className="flex-1 space-y-4">
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-11 w-40" />
          </div>
        </div>
      ) : book ? (
        <>
          <div className="flex flex-col lg:flex-row gap-8 mb-10">
            {/* Cover with tilt */}
            <div
              className="lg:w-[260px] shrink-0 transition-transform duration-150"
              style={{
                transform: `perspective(600px) rotateY(${tilt.x}deg) rotateX(${-tilt.y}deg)`,
              }}
              onMouseMove={e => {
                const r = e.currentTarget.getBoundingClientRect();
                setTilt({
                  x: ((e.clientX - r.left) / r.width - 0.5) * 12,
                  y: ((e.clientY - r.top) / r.height - 0.5) * 12,
                });
              }}
              onMouseLeave={() => setTilt({ x: 0, y: 0 })}
            >
              <div className="w-full h-[380px] rounded-xl overflow-hidden shadow-lg bg-neutral-100 dark:bg-slate-700">
                {book.cover_image ? (
                  <img
                    src={bookCoverUrl(book.cover_image, 520)}
                    alt={`Cover of ${book.title}`}
                    width={260}
                    height={380}
                    className="w-full h-full object-cover"
                    loading="eager"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen size={60} className="text-neutral-300 dark:text-slate-500" />
                  </div>
                )}
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start gap-3 flex-wrap mb-2">
                {avail && <Badge variant={avail.variant}>{avail.label}</Badge>}
                <Badge variant="info">{book.category}</Badge>
              </div>

              <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-2 leading-tight">
                {book.title}
              </h1>
              <p className="text-body-lg text-neutral-500 dark:text-slate-400 mb-3">
                by{' '}
                <Link
                  to={`/student/browse?author=${encodeURIComponent(book.author)}`}
                  className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
                >
                  {book.author}
                </Link>
              </p>

              <div className="flex items-center gap-3 mb-5">
                <StarRating value={0} showValue size={18} />
                <span className="text-body-sm text-neutral-400 dark:text-slate-500">
                  ({reviewsCount ?? 0} reviews)
                </span>
              </div>

              {/* Metadata grid */}
              <div className="grid grid-cols-2 gap-x-8 gap-y-3 mb-6 text-body-sm">
                {book.publisher && (
                  <>
                    <span className="text-neutral-400 dark:text-slate-500">Publisher</span>
                    <span className="text-neutral-700 dark:text-slate-200">{book.publisher}</span>
                  </>
                )}
                {book.isbn && (
                  <>
                    <span className="text-neutral-400 dark:text-slate-500">ISBN</span>
                    <span className="font-mono text-neutral-700 dark:text-slate-200">{book.isbn}</span>
                  </>
                )}
                {book.language && (
                  <>
                    <span className="text-neutral-400 dark:text-slate-500">Language</span>
                    <span className="text-neutral-700 dark:text-slate-200">{book.language}</span>
                  </>
                )}
                {book.pages && (
                  <>
                    <span className="text-neutral-400 dark:text-slate-500">Pages</span>
                    <span className="text-neutral-700 dark:text-slate-200">{book.pages}</span>
                  </>
                )}
              </div>

              {/* Availability bar */}
              <div className="flex items-center gap-6 p-4 rounded-xl bg-neutral-50 dark:bg-slate-800 mb-6 text-body-sm">
                <div>
                  <span className="text-neutral-400 dark:text-slate-500 block">Total Copies</span>
                  <span className="font-semibold text-neutral-900 dark:text-slate-100">
                    {book.total_copies}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-400 dark:text-slate-500 block">Available</span>
                  <span className="font-semibold text-neutral-900 dark:text-slate-100">
                    {book.available_copies}
                  </span>
                </div>
              </div>

              {/* Action row */}
              <div className="flex items-center gap-3 flex-wrap">
                <ActionButton
                  bookId={book.id}
                  availableCopies={book.available_copies}
                  book={book}
                  className="flex-1 sm:flex-none justify-center"
                />

                {/* Heart = Add to Favorites */}
                <button
                  onClick={toggleFavorite}
                  aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                  className="h-11 w-11 rounded-lg border border-neutral-200 dark:border-slate-600 flex items-center justify-center hover:bg-neutral-50 dark:hover:bg-slate-700 transition-colors"
                >
                  <Heart
                    size={18}
                    className={isFavorited ? 'fill-rose-500 text-rose-500' : 'text-neutral-400'}
                  />
                </button>

                {/* Bookmark = Reserve */}
                <button
                  onClick={() => setReserveOpen(true)}
                  aria-label="Reserve this book"
                  disabled={bookmarkActionState.state === 'reserved' || bookmarkActionState.state === 'borrowed' || bookmarkActionState.state === 'pending'}
                  className="h-11 w-11 rounded-lg border border-neutral-200 dark:border-slate-600 flex items-center justify-center hover:bg-neutral-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Bookmark
                    size={18}
                    className={
                      bookmarkActionState.state === 'reserved'
                        ? 'fill-violet-500 text-violet-500'
                        : 'text-neutral-400'
                    }
                  />
                </button>

                <span className="flex items-center gap-1 text-caption text-neutral-400 dark:text-slate-500">
                  <Eye size={12} /> {viewsCount}
                </span>
              </div>

              {/* Reserve modal triggered by bookmark */}
              {book && (
                <ReserveConfirmModal
                  isOpen={reserveOpen}
                  onClose={() => {
                    setReserveOpen(false);
                    queryClient.invalidateQueries({ queryKey: ['book-action-state', book.id] });
                    queryClient.invalidateQueries({ queryKey: ['student-stats'] });
                  }}
                  book={book}
                />
              )}
            </div>
          </div>

          {/* Content Tabs */}
          <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 mb-8">
            <div className="flex border-b border-neutral-100 dark:border-slate-700">
              {TABS.map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-6 py-3.5 text-body-md font-medium relative transition-colors focus:outline-none
                    ${tab === t
                      ? 'text-primary-600 dark:text-primary-400'
                      : 'text-neutral-500 dark:text-slate-400 hover:text-neutral-700 dark:hover:text-slate-200'
                    }`}
                >
                  {t === 'Reviews' ? `Reviews (${reviewsCount ?? 0})` : t}
                  {tab === t && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 dark:bg-primary-400" />
                  )}
                </button>
              ))}
            </div>

            <div className="p-6">
              {tab === 'Summary' && (
                <div className="prose dark:prose-invert max-w-none text-body-md text-neutral-700 dark:text-slate-200 leading-relaxed">
                  <p>{book.summary || book.description || 'No summary available for this book.'}</p>
                </div>
              )}

              {tab === 'Reviews' && (
                <ReviewsList bookId={book.id} />
              )}

              {tab === 'Statistics' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Views', value: viewsCount, icon: '👁' },
                    { label: 'Total Likes', value: likeCount, icon: '❤️' },
                    { label: 'Reviews', value: reviewsCount ?? 0, icon: '✍️' },
                    { label: 'Copies', value: book.total_copies, icon: '📚' },
                  ].map(s => (
                    <div
                      key={s.label}
                      className="text-center p-4 rounded-xl bg-neutral-50 dark:bg-slate-800"
                    >
                      <div className="text-2xl mb-2">{s.icon}</div>
                      <p className="font-display font-bold text-2xl text-neutral-900 dark:text-slate-100">
                        {s.value}
                      </p>
                      <p className="text-body-sm text-neutral-500 dark:text-slate-400">{s.label}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Related books */}
          {related && related.length > 0 && (
            <div>
              <h2 className="font-display font-bold text-heading-lg text-neutral-900 dark:text-slate-100 mb-5">
                You May Also Like
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {related.map(b => (
                  <BookCard key={b.id} book={b} showAction />
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-16">
          <p className="text-body-lg text-neutral-500 dark:text-slate-400">Book not found.</p>
        </div>
      )}

      {/* Mobile sticky action bar */}
      {book && (
        <div className="lg:hidden fixed bottom-16 left-0 right-0 z-30 px-4 pb-2">
          <ActionButton
            bookId={book.id}
            availableCopies={book.available_copies}
            book={book}
            className="w-full justify-center h-12 rounded-xl shadow-lg"
          />
        </div>
      )}
    </div>
  );
}
