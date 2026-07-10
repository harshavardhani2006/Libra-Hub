import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { BookCard } from '@/components/BookCard';
import { BookCardSkeleton } from '@/components/ui/Skeleton';
import type { Book } from '@/types/database.types';

const TABS = [
  { key: 'borrowed', label: 'Most Borrowed' },
  { key: 'rated',    label: 'Highest Rated' },
  { key: 'viewed',   label: 'Most Viewed' },
] as const;

type TabKey = typeof TABS[number]['key'];

async function fetchPopular(tab: TabKey): Promise<Book[]> {
  // For Phase 3 we sort by available_copies DESC as a proxy until borrow counts exist
  const { data } = await supabase
    .from('books')
    .select('*')
    .order(tab === 'rated' ? 'updated_at' : 'created_at', { ascending: false })
    .limit(5);
  return data ?? [];
}

export function PopularBooksSection() {
  const [activeTab, setActiveTab] = useState<TabKey>('borrowed');

  const { data, isLoading } = useQuery({
    queryKey: ['popular-books', activeTab],
    queryFn: () => fetchPopular(activeTab),
    staleTime: 300_000,
  });

  return (
    <section className="py-16 bg-neutral-50 dark:bg-dark-base">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-8">
          Popular Books
        </h2>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Book popularity categories"
          className="relative flex gap-1 border-b border-neutral-200 dark:border-slate-700 mb-8"
        >
          {TABS.map(tab => (
            <button
              key={tab.key}
              role="tab"
              aria-selected={activeTab === tab.key}
              aria-controls={`popular-tab-${tab.key}`}
              id={`popular-tab-btn-${tab.key}`}
              onClick={() => setActiveTab(tab.key)}
              className={`
                px-5 py-2.5 text-body-md font-medium transition-colors relative
                focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-inset
                ${activeTab === tab.key
                  ? 'text-primary-600 dark:text-primary-400'
                  : 'text-neutral-500 dark:text-slate-400 hover:text-neutral-700 dark:hover:text-slate-200'}
              `}
            >
              {tab.label}
              {activeTab === tab.key && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 dark:bg-primary-400 rounded-full" />
              )}
            </button>
          ))}
        </div>

        {/* Books row */}
        <div
          role="tabpanel"
          id={`popular-tab-${activeTab}`}
          aria-labelledby={`popular-tab-btn-${activeTab}`}
          className="flex gap-5 overflow-x-auto pb-4"
        >
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="shrink-0 w-64"><BookCardSkeleton /></div>
              ))
            : data?.map(book => (
                <div key={book.id} className="shrink-0 w-64">
                  <BookCard book={book} showAction={false} />
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
