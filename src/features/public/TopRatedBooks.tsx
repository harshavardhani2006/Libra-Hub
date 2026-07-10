import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { BookCard } from '@/components/BookCard';
import { BookCardSkeleton } from '@/components/ui/Skeleton';
import type { Book } from '@/types/database.types';

async function fetchTopRated(): Promise<Book[]> {
  // In Phase 3, since no reviews yet, show recently added books as a placeholder
  // Phase 5 will wire real avg ratings from book_reviews
  const { data } = await supabase
    .from('books')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(6);
  return data ?? [];
}

export function TopRatedBooks() {
  const { data, isLoading } = useQuery({
    queryKey: ['top-rated-books'],
    queryFn: fetchTopRated,
    staleTime: 300_000,
  });

  return (
    <section className="py-16 bg-white dark:bg-dark-surface">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h2 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-2">
            Top Rated Books
          </h2>
          <p className="text-body-lg text-neutral-500 dark:text-slate-400">
            Highly recommended by our community
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <BookCardSkeleton key={i} />)
            : data?.slice(0, 4).map(book => <BookCard key={book.id} book={book} showAction={false} />)}
        </div>
      </div>
    </section>
  );
}
