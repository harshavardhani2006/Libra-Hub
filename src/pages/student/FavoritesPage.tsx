import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bookmark, BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { StarRating } from '@/components/ui/StarRating';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Book } from '@/types/database.types';

interface FavoriteBook extends Book {
  favorite_id: string;
  avg_rating?: number;
  likes_count?: number;
}

async function fetchFavorites(userId: string): Promise<FavoriteBook[]> {
  const { data, error } = await supabase
    .from('favorites')
    .select('id, book:books(*)')
    .eq('student_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((f: any) => ({
    ...f.book,
    favorite_id: f.id,
  }));
}

function getAvailBadge(available: number) {
  if (available === 0) return { label: 'Out of Stock', variant: 'danger' as const };
  if (available <= 2) return { label: 'Low Stock', variant: 'warning' as const };
  return { label: 'Available', variant: 'success' as const };
}

// ─── Favorite card with remove action ────────────────────────────────────────

function FavoriteCard({
  book,
  onRemove,
  removing,
}: {
  book: FavoriteBook;
  onRemove: () => void;
  removing: boolean;
}) {
  const avail = getAvailBadge(book.available_copies);

  return (
    <div className="group relative rounded-xl overflow-hidden bg-white dark:bg-dark-surface border border-neutral-100 dark:border-slate-700 shadow-sm hover:-translate-y-1 hover:shadow-lg transition-all duration-200">
      {/* Remove button */}
      <button
        onClick={e => { e.preventDefault(); onRemove(); }}
        disabled={removing}
        title="Remove from favorites"
        className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-white/90 dark:bg-slate-800/90 border border-neutral-200 dark:border-slate-600 flex items-center justify-center text-neutral-400 hover:text-danger-500 hover:border-danger-300 transition-colors shadow-sm"
      >
        <Bookmark size={13} className={removing ? 'opacity-50' : 'fill-current text-primary-500'} />
      </button>

      <Link to={`/student/books/${book.id}`} className="block">
        {/* Cover */}
        <div className="relative h-48 bg-neutral-100 dark:bg-slate-700 overflow-hidden">
          {book.cover_image ? (
            <img
              src={book.cover_image}
              alt={`Cover of ${book.title}`}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BookOpen size={40} className="text-neutral-300 dark:text-slate-500" />
            </div>
          )}
          <div className="absolute top-2 left-2">
            <Badge variant={avail.variant}>{avail.label}</Badge>
          </div>
        </div>

        {/* Body */}
        <div className="p-4">
          <h3 className="font-display font-semibold text-heading-sm text-neutral-900 dark:text-slate-100 line-clamp-2 leading-snug mb-1">
            {book.title}
          </h3>
          <p className="text-body-sm text-neutral-500 dark:text-slate-400 truncate mb-2">
            {book.author}
          </p>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary-50 dark:bg-slate-700 text-primary-600 dark:text-primary-400">
              {book.category}
            </span>
            <StarRating value={book.avg_rating ?? 0} size={11} />
          </div>
        </div>
      </Link>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function FavoritesPage() {
  const { user } = useAuth();
  const { success: toastSuccess } = useToast();
  const queryClient = useQueryClient();

  const { data: favorites, isLoading } = useQuery({
    queryKey: ['favorites', user?.id],
    queryFn: () => fetchFavorites(user!.id),
    enabled: !!user,
  });

  const removeMutation = useMutation({
    mutationFn: async (favoriteId: string) => {
      const { error } = await supabase.from('favorites').delete().eq('id', favoriteId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['student-stats', user?.id] });
      toastSuccess('Removed from favorites.');
    },
  });

  return (
    <div className="page-enter">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
          My Favorites
        </h1>
        <p className="text-body-md text-neutral-500 dark:text-slate-400 mt-1">
          {isLoading
            ? 'Loading...'
            : `${favorites?.length ?? 0} book${favorites?.length !== 1 ? 's' : ''} saved`}
        </p>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : favorites?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 rounded-full bg-primary-50 dark:bg-slate-800 flex items-center justify-center mb-5">
            <Bookmark size={36} className="text-primary-400" />
          </div>
          <h2 className="font-display font-semibold text-heading-lg text-neutral-700 dark:text-slate-200 mb-2">
            No favorites yet
          </h2>
          <p className="text-body-md text-neutral-500 dark:text-slate-400 mb-6 max-w-sm">
            Browse books and tap the heart icon to save them here.
          </p>
          <Link
            to="/student/browse"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-lg font-medium text-body-md transition-colors"
          >
            <BookOpen size={16} />
            Browse Books
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {(favorites ?? []).map(book => (
            <FavoriteCard
              key={book.id}
              book={book}
              onRemove={() => removeMutation.mutate(book.favorite_id)}
              removing={removeMutation.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}
