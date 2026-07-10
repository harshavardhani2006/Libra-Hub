import { useState } from 'react';
import { Heart, Eye, BookOpen, Clock, CheckCircle, Bookmark, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/Badge';
import { StarRating } from '@/components/ui/StarRating';
import { useBookActionState } from '@/hooks/useBookActionState';
import { useBookFavorite } from '@/hooks/useBookFavorite';
import { checkBorrowEligibility } from '@/hooks/useBorrowEligibility';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { BorrowConfirmModal } from '@/features/student/modals/BorrowConfirmModal';
import { ReserveConfirmModal } from '@/features/student/modals/ReserveConfirmModal';
import { bookCoverUrl } from '@/lib/storageUrl';
import type { Book } from '@/types/database.types';

interface BookCardProps {
  book: Book & {
    avg_rating?: number;
    likes_count?: number;
    views_count?: number;
  };
  showAction?: boolean;
  linkPrefix?: string;
}

function getAvailabilityBadge(available: number) {
  if (available === 0) return { label: 'Out of Stock', variant: 'danger' as const };
  if (available <= 2) return { label: 'Low Stock', variant: 'warning' as const };
  return { label: 'Available', variant: 'success' as const };
}

function formatCount(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toString();
}

// ─── Card action button (reads from useBookActionState) ───────────────────

function CardActionButton({ book }: { book: Book }) {
  const { user } = useAuth();
  const { error: toastError } = useToast();
  const queryClient = useQueryClient();
  const actionState = useBookActionState(book.id, book.available_copies);
  const [borrowOpen, setBorrowOpen] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleBorrowClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) return;
    setChecking(true);
    try {
      const eligibility = await checkBorrowEligibility(user.id, book.id);
      if (!eligibility.eligible) {
        toastError(eligibility.message);
        return;
      }
      setBorrowOpen(true);
    } finally {
      setChecking(false);
    }
  };

  const handleReserveClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setReserveOpen(true);
  };

  const handleModalClose = () => {
    setBorrowOpen(false);
    setReserveOpen(false);
    queryClient.invalidateQueries({ queryKey: ['book-action-state', book.id] });
  };

  const { state, queuePosition } = actionState;

  let buttonContent: React.ReactNode;
  let buttonClass = '';
  let disabled = false;
  let onClick: ((e: React.MouseEvent) => void) | undefined;

  switch (state) {
    case 'loading':
      buttonContent = <Loader2 size={14} className="animate-spin mx-auto" />;
      disabled = true;
      buttonClass = 'bg-neutral-100 dark:bg-slate-700 text-neutral-400';
      break;
    case 'borrowed':
      buttonContent = (
        <>
          <CheckCircle size={13} />
          Borrowing
        </>
      );
      disabled = true;
      buttonClass =
        'bg-success-50 dark:bg-green-900/30 text-success-700 dark:text-success-400 border border-success-200 dark:border-green-700';
      break;
    case 'pending':
      buttonContent = (
        <>
          <Clock size={13} className="animate-pulse" />
          Pending…
        </>
      );
      disabled = true;
      buttonClass =
        'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-700';
      break;
    case 'reserved':
      buttonContent = (
        <>
          <Bookmark size={13} className="fill-violet-500" />
          #{queuePosition} in queue
        </>
      );
      disabled = true;
      buttonClass =
        'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400 border border-violet-200 dark:border-violet-700';
      break;
    case 'reserve':
      buttonContent = 'Reserve Book';
      buttonClass =
        'bg-transparent border border-primary-600 text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700';
      onClick = handleReserveClick;
      break;
    case 'unauthenticated':
    case 'borrow':
    default:
      buttonContent = checking ? (
        <Loader2 size={14} className="animate-spin mx-auto" />
      ) : (
        'Request Borrow'
      );
      buttonClass = 'bg-primary-600 hover:bg-primary-500 text-white';
      onClick = handleBorrowClick;
      disabled = checking;
      break;
  }

  return (
    <>
      <button
        onClick={onClick ?? ((e) => e.preventDefault())}
        disabled={disabled}
        className={`
          mt-1 w-full h-9 rounded-md text-body-sm font-medium transition-all duration-150
          flex items-center justify-center gap-1.5
          active:scale-[0.97] focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-1
          disabled:cursor-not-allowed disabled:opacity-80
          ${buttonClass}
        `}
      >
        {buttonContent}
      </button>

      <BorrowConfirmModal isOpen={borrowOpen} onClose={handleModalClose} book={book} />
      <ReserveConfirmModal isOpen={reserveOpen} onClose={handleModalClose} book={book} />
    </>
  );
}

// ─── Card interaction row (like + bookmark + views) ──────────────────────

interface CardInteractionRowProps {
  book: Book;
  showAction: boolean;
  initialLikes: number;
  views: number;
}

function CardInteractionRow({ book, showAction, initialLikes, views }: CardInteractionRowProps) {
  const { user } = useAuth();
  const { isFavorited, toggleFavorite, favLoading } = useBookFavorite(book.id);
  const [reserveOpen, setReserveOpen] = useState(false);
  const queryClient = useQueryClient();
  const actionState = useBookActionState(book.id, book.available_copies);

  const isAlreadyReservedOrBorrowed =
    actionState.state === 'reserved' ||
    actionState.state === 'borrowed' ||
    actionState.state === 'pending';

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) return;
    toggleFavorite();
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user || isAlreadyReservedOrBorrowed) return;
    setReserveOpen(true);
  };

  return (
    <>
      <div className="flex items-center justify-between mt-1">
        {/* Left: like count + view count */}
        <div className="flex items-center gap-3 text-caption text-neutral-400 dark:text-slate-500">
          <button
            onClick={handleFavorite}
            disabled={favLoading || !user}
            aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
            className="flex items-center gap-1 transition-colors hover:text-rose-500 disabled:pointer-events-none focus:outline-none"
          >
            <Heart
              size={13}
              className={`transition-colors ${isFavorited ? 'fill-rose-500 text-rose-500' : ''}`}
            />
            <span>{formatCount(initialLikes)}</span>
          </button>
          <span className="flex items-center gap-1">
            <Eye size={13} />
            {formatCount(views)}
          </span>
        </div>

        {/* Right: bookmark (reserve) icon */}
        {user && (
          <button
            onClick={handleBookmark}
            disabled={isAlreadyReservedOrBorrowed}
            aria-label={
              actionState.state === 'reserved'
                ? 'Already reserved'
                : actionState.state === 'borrowed'
                  ? 'Currently borrowing'
                  : 'Reserve this book'
            }
            className="p-1 rounded-md transition-colors hover:text-violet-500 disabled:pointer-events-none focus:outline-none"
          >
            <Bookmark
              size={14}
              className={`transition-colors ${
                actionState.state === 'reserved'
                  ? 'fill-violet-500 text-violet-500'
                  : actionState.state === 'borrowed' || actionState.state === 'pending'
                    ? 'text-neutral-300 dark:text-slate-600'
                    : 'text-neutral-400 dark:text-slate-500'
              }`}
            />
          </button>
        )}
      </div>

      {/* Main action button (borrow / reserve / status) */}
      {showAction && <CardActionButton book={book} />}

      {/* Reserve modal triggered by bookmark */}
      <ReserveConfirmModal
        isOpen={reserveOpen}
        onClose={() => {
          setReserveOpen(false);
          queryClient.invalidateQueries({ queryKey: ['book-action-state', book.id] });
          queryClient.invalidateQueries({ queryKey: ['student-stats'] });
        }}
        book={book}
      />
    </>
  );
}

// ─── BookCard ─────────────────────────────────────────────────────────────

export function BookCard({
  book,
  showAction = false,
  linkPrefix = '/student/books',
}: BookCardProps) {
  const avail = getAvailabilityBadge(book.available_copies);
  const rating = book.avg_rating ?? 0;
  const likes = book.likes_count ?? 0;
  const views = book.views_count ?? 0;

  return (
    <Link
      to={`${linkPrefix}/${book.id}`}
      className="group block rounded-xl overflow-hidden bg-white dark:bg-dark-surface border border-neutral-100 dark:border-slate-700 shadow-sm hover:-translate-y-1 hover:shadow-lg transition-all duration-200"
      aria-label={`${book.title} by ${book.author}`}
    >
      {/* Cover image */}
      <div className="relative overflow-hidden h-48 bg-neutral-100 dark:bg-slate-700">
        {book.cover_image ? (
          <img
            src={bookCoverUrl(book.cover_image, 280)}
            alt={`Cover of ${book.title}`}
            width={280}
            height={192}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen size={40} className="text-neutral-300 dark:text-slate-500" />
          </div>
        )}
        {/* Availability badge */}
        <div className="absolute top-2 left-2">
          <Badge variant={avail.variant}>{avail.label}</Badge>
        </div>
        {/* Rating overlay */}
        <div className="absolute top-2 right-2 bg-black/60 rounded-full px-2 py-0.5 flex items-center gap-1">
          <StarRating value={rating} size={11} />
          <span className="text-white text-[11px] font-medium">
            {rating > 0 ? rating.toFixed(1) : '—'}
          </span>
        </div>
      </div>

      {/* Card body */}
      <div className="p-4 flex flex-col gap-2">
        <h3 className="font-display font-semibold text-heading-sm text-neutral-900 dark:text-slate-100 line-clamp-2 leading-snug">
          {book.title}
        </h3>
        <p className="text-body-sm text-neutral-500 dark:text-slate-400 truncate">{book.author}</p>

        {/* Category chip */}
        <div>
          <span className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary-50 dark:bg-slate-700 text-primary-600 dark:text-primary-400">
            {book.category}
          </span>
        </div>

        {/* Likes + Views + Favorite + Bookmark */}
        <CardInteractionRow book={book} showAction={showAction} initialLikes={likes} views={views} />
      </div>
    </Link>
  );
}
