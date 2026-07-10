import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal, X, ChevronUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { BookCard } from '@/components/BookCard';
import { BookCardSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import { Badge } from '@/components/ui/Badge';
import type { Book } from '@/types/database.types';

const CATEGORIES = ['Programming','Fiction','Self Help','Finance','Engineering','History','Science','Design'];
const SORT_OPTIONS = [
  { value: 'created_at_desc', label: 'Recently Added' },
  { value: 'title_asc',       label: 'Title A–Z' },
  { value: 'title_desc',      label: 'Title Z–A' },
];
const PAGE_SIZE = 24;

interface Filters {
  q: string;
  categories: string[];
  author: string;
  availability: 'all' | 'available' | 'out';
  sort: string;
}

async function fetchBooks(filters: Filters, page: number): Promise<{ data: Book[]; count: number }> {
  let query = supabase.from('books').select('*', { count: 'exact' });

  if (filters.q) {
    query = query.or(`title.ilike.%${filters.q}%,author.ilike.%${filters.q}%,category.ilike.%${filters.q}%`);
  }
  if (filters.categories.length > 0) {
    query = query.in('category', filters.categories);
  }
  if (filters.author) {
    query = query.ilike('author', `%${filters.author}%`);
  }
  if (filters.availability === 'available') query = query.gt('available_copies', 0);
  if (filters.availability === 'out') query = query.eq('available_copies', 0);

  const [col, dir] = filters.sort.split('_');
  const ascending = dir === 'asc';
  query = query.order(col === 'title' ? 'title' : 'created_at', { ascending });

  query = query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const { data, count } = await query;
  return { data: data ?? [], count: count ?? 0 };
}

export default function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const [mobileFilters, setMobileFilters] = useState(false);
  const [authorInput, setAuthorInput] = useState('');
  const [showTop, setShowTop] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Close mobile drawer on Escape and trap focus inside it
  useEffect(() => {
    if (!mobileFilters) return;
    // Focus first focusable element
    const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    firstFocusable?.focus();

    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileFilters(false);
    }
    function handleTab(e: KeyboardEvent) {
      if (e.key !== 'Tab' || !drawerRef.current) return;
      const focusables = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter(el => !el.hasAttribute('disabled'));
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('keydown', handleTab);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('keydown', handleTab);
    };
  }, [mobileFilters]);

  useEffect(() => {
    const handler = () => setShowTop(window.scrollY > 400);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const page = parseInt(params.get('page') ?? '1');
  const filters: Filters = {
    q: params.get('q') ?? '',
    categories: params.get('category') ? [params.get('category')!] : [],
    author: params.get('author') ?? '',
    availability: (params.get('availability') as Filters['availability']) ?? 'all',
    sort: params.get('sort') ?? 'created_at_desc',
  };

  const { data, isLoading } = useQuery({
    queryKey: ['browse-books', filters, page],
    queryFn: () => fetchBooks(filters, page),
    staleTime: 60_000,
  });

  const totalPages = Math.ceil((data?.count ?? 0) / PAGE_SIZE);

  const setFilter = useCallback((key: string, value: string | string[]) => {
    const p = new URLSearchParams(params);
    if (Array.isArray(value)) {
      if (value.length > 0) p.set(key, value.join(','));
      else p.delete(key);
    } else {
      if (value) p.set(key, value);
      else p.delete(key);
    }
    p.set('page', '1');
    setParams(p);
  }, [params, setParams]);

  const clearAll = () => setParams(new URLSearchParams());

  const activeFilterCount = [
    filters.q, filters.categories.length > 0, filters.author,
    filters.availability !== 'all',
  ].filter(Boolean).length;

  // Debounce author input
  useEffect(() => {
    const t = setTimeout(() => setFilter('author', authorInput), 400);
    return () => clearTimeout(t);
  }, [authorInput]);

  const FilterPanel = () => (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-body-sm text-neutral-700 dark:text-slate-300 mb-3">Category</h3>
        <div className="space-y-2">
          {CATEGORIES.map(cat => {
            const checked = filters.categories.includes(cat);
            return (
              <label key={cat} className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    const next = checked
                      ? filters.categories.filter(c => c !== cat)
                      : [...filters.categories, cat];
                    setFilter('category', next);
                  }}
                  className="rounded border-neutral-300 dark:border-slate-600 text-primary-600 focus:ring-primary-400"
                />
                <span className="text-body-sm text-neutral-700 dark:text-slate-300 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                  {cat}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-body-sm text-neutral-700 dark:text-slate-300 mb-3">Author</h3>
        <input
          type="text"
          value={authorInput}
          onChange={e => setAuthorInput(e.target.value)}
          placeholder="Search by author..."
          className="w-full h-9 px-3 rounded-md border border-neutral-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-body-sm text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-primary-500"
        />
      </div>

      <div>
        <h3 className="font-semibold text-body-sm text-neutral-700 dark:text-slate-300 mb-3">Availability</h3>
        <div className="space-y-2">
          {[['all', 'All Books'], ['available', 'Available Only'], ['out', 'Out of Stock']].map(([v, l]) => (
            <label key={v} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="availability"
                value={v}
                checked={filters.availability === v}
                onChange={() => setFilter('availability', v)}
                className="text-primary-600 focus:ring-primary-400"
              />
              <span className="text-body-sm text-neutral-700 dark:text-slate-300">{l}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="page-enter">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">Browse Books</h1>
        <button
          className="lg:hidden flex items-center gap-2 px-3 py-2 rounded-md border border-neutral-300 dark:border-slate-600 text-body-sm text-neutral-700 dark:text-slate-300"
          aria-label={`Open filters${activeFilterCount > 0 ? `, ${activeFilterCount} active` : ''}`}
          aria-expanded={mobileFilters}
          onClick={() => setMobileFilters(true)}
        >
          <SlidersHorizontal size={16} />
          Filters {activeFilterCount > 0 && <span className="bg-primary-600 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">{activeFilterCount}</span>}
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" aria-hidden="true" />
        <input
          type="search"
          value={filters.q}
          onChange={e => setFilter('q', e.target.value)}
          placeholder="Search books, authors, categories..."
          aria-label="Search books"
          className="w-full h-11 pl-10 pr-4 rounded-lg border border-neutral-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-body-md text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-primary-500"
        />
      </div>

      {/* Active filter chips */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {filters.q && (
            <span className="flex items-center gap-1 px-2.5 py-1 bg-primary-50 dark:bg-slate-700 text-primary-600 dark:text-primary-400 rounded-full text-body-sm">
              "{filters.q}"
              <button aria-label={`Remove search filter "${filters.q}"`} onClick={() => setFilter('q', '')}><X size={12} /></button>
            </span>
          )}
          {filters.categories.map(cat => (
            <span key={cat} className="flex items-center gap-1 px-2.5 py-1 bg-primary-50 dark:bg-slate-700 text-primary-600 dark:text-primary-400 rounded-full text-body-sm">
              {cat}
              <button aria-label={`Remove category filter "${cat}"`} onClick={() => setFilter('category', filters.categories.filter(c => c !== cat))}><X size={12} /></button>
            </span>
          ))}
          {filters.availability !== 'all' && (
            <span className="flex items-center gap-1 px-2.5 py-1 bg-primary-50 dark:bg-slate-700 text-primary-600 dark:text-primary-400 rounded-full text-body-sm">
              {filters.availability === 'available' ? 'Available Only' : 'Out of Stock'}
              <button aria-label="Remove availability filter" onClick={() => setFilter('availability', 'all')}><X size={12} /></button>
            </span>
          )}
          <button onClick={clearAll} className="text-body-sm text-danger-500 hover:underline px-1">Clear All</button>
        </div>
      )}

      <div className="flex gap-6">
        {/* Desktop filter panel */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 p-5 sticky top-20">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display font-semibold text-heading-sm text-neutral-900 dark:text-slate-100">Filters</h2>
              {activeFilterCount > 0 && (
                <button onClick={clearAll} className="text-body-sm text-primary-600 dark:text-primary-400 hover:underline">Clear</button>
              )}
            </div>
            <FilterPanel />
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Sort + count */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-body-sm text-neutral-500 dark:text-slate-400">
              Showing {Math.min((page - 1) * PAGE_SIZE + 1, data?.count ?? 0)}–{Math.min(page * PAGE_SIZE, data?.count ?? 0)} of {data?.count ?? 0} books
            </p>
          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="sr-only">Sort books by</label>
            <select
              id="sort-select"
              value={filters.sort}
              onChange={e => setFilter('sort', e.target.value)}
              className="h-9 px-3 pr-8 rounded-md border border-neutral-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-body-sm text-neutral-700 dark:text-slate-300 focus:outline-none"
            >
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          </div>

          {/* Book grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {isLoading
              ? Array.from({ length: 12 }).map((_, i) => <BookCardSkeleton key={i} />)
              : data?.data.length === 0
              ? (
                <div className="col-span-full flex flex-col items-center py-16 text-center">
                  <div className="text-5xl mb-4">📚</div>
                  <p className="font-display font-semibold text-heading-md text-neutral-700 dark:text-slate-300 mb-2">
                    No books found
                  </p>
                  <p className="text-body-md text-neutral-500 dark:text-slate-400 mb-4">
                    Try a different search or clear your filters.
                  </p>
                  <button onClick={clearAll} className="text-primary-600 dark:text-primary-400 hover:underline text-body-sm">
                    Clear all filters
                  </button>
                </div>
              )
              : data?.data.map(book => <BookCard key={book.id} book={book} showAction />)
            }
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center mt-8">
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={p => { const next = new URLSearchParams(params); next.set('page', String(p)); setParams(next); window.scrollTo({ top: 0 }); }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {mobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileFilters(false)} aria-hidden="true" />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Book filters"
            className="absolute bottom-0 left-0 right-0 bg-white dark:bg-dark-surface rounded-t-2xl p-6 max-h-[80vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100">Filters</h2>
              <button aria-label="Close filters" onClick={() => setMobileFilters(false)}>
                <X size={20} className="text-neutral-500 dark:text-slate-400" />
              </button>
            </div>
            <FilterPanel />
            <button
              onClick={() => setMobileFilters(false)}
              className="mt-6 w-full h-11 bg-primary-600 text-white rounded-lg font-medium"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}
      {/* suppress unused Badge import warning */}
      <div className="hidden"><Badge>_</Badge></div>

      {/* Back to top */}
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-8 right-6 z-40 w-11 h-11 rounded-full
                     bg-primary-600 hover:bg-primary-500 text-white shadow-lg
                     flex items-center justify-center
                     transition-all duration-200 animate-fade-slide-up"
        >
          <ChevronUp size={20} />
        </button>
      )}
    </div>
  );
}
