import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { BookCard } from '@/components/BookCard';
import { BookCardSkeleton } from '@/components/ui/Skeleton';

async function fetchFeatured() {
  const { data } = await supabase
    .from('books')
    .select('*')
    .eq('is_featured', true)
    .limit(10);
  return data ?? [];
}

export function FeaturedBooks() {
  const { data, isLoading } = useQuery({ queryKey: ['featured-books'], queryFn: fetchFeatured, staleTime: 300_000 });

  return (
    <section id="featured" className="py-16 bg-neutral-50 dark:bg-dark-base">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
            Featured Books
          </h2>
          <Link to="/register" className="flex items-center gap-1 text-body-md text-primary-600 dark:text-primary-400 hover:underline font-medium">
            View All <ArrowRight size={16} />
          </Link>
        </div>

        <div className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-thin">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="shrink-0 w-64 snap-start"><BookCardSkeleton /></div>
              ))
            : data?.map(book => (
                <div key={book.id} className="shrink-0 w-64 snap-start">
                  <BookCard book={book} showAction={false} />
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
