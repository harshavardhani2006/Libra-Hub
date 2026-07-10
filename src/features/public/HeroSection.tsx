import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { bookCoverUrl } from '@/lib/storageUrl';
import type { Book } from '@/types/database.types';

const PLACEHOLDERS = ['Search by book title...', 'Search by author name...', 'Search by category...'];

export function HeroSection() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Book[]>([]);
  const [open, setOpen] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [showPlaceholder, setShowPlaceholder] = useState(true);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Animated placeholder cycle
  useEffect(() => {
    const interval = setInterval(() => {
      setShowPlaceholder(false);
      setTimeout(() => {
        setPlaceholderIndex(i => (i + 1) % PLACEHOLDERS.length);
        setShowPlaceholder(true);
      }, 300);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) { setResults([]); setOpen(false); return; }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const { data } = await supabase
        .from('books')
        .select('*')
        .or(`title.ilike.%${query}%,author.ilike.%${query}%,category.ilike.%${query}%`)
        .limit(6);
      setResults(data ?? []);
      setOpen(true);
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <section id="home" className="relative min-h-[85vh] flex items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-900 via-purple-900 to-indigo-800 pt-16">
      {/* Animated background shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-lg bg-white/5 backdrop-blur-sm animate-pulse"
            style={{
              width: `${80 + i * 20}px`,
              height: `${110 + i * 20}px`,
              left: `${5 + i * 15}%`,
              top: `${10 + (i % 3) * 25}%`,
              animationDelay: `${i * 0.5}s`,
              animationDuration: `${3 + i}s`,
              transform: `rotate(${-10 + i * 6}deg)`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-3xl mx-auto px-4 text-center">
        <h1 className="font-display font-bold text-white mb-4" style={{ fontSize: 'clamp(2.5rem, 6vw, 3.5rem)', lineHeight: 1.1 }}>
          LibraHub
        </h1>
        <p className="text-2xl font-display font-semibold text-indigo-200 mb-4">
          Discover. Borrow. Read. Return.
        </p>
        <p className="text-lg text-indigo-100/80 mb-10 max-w-xl mx-auto leading-relaxed">
          Your smart digital library — explore thousands of books, manage borrowings, and track your reading journey all in one place.
        </p>

        {/* Search bar */}
        <div ref={wrapperRef} className="relative max-w-xl mx-auto mb-8">
          <div className="relative flex items-center bg-white dark:bg-slate-800 rounded-xl shadow-xl overflow-hidden">
            <Search size={20} className="absolute left-4 text-neutral-400 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && query.trim()) navigate(`/student/browse?q=${encodeURIComponent(query)}`); }}
              placeholder={showPlaceholder ? PLACEHOLDERS[placeholderIndex] : ''}
              className="flex-1 h-14 pl-12 pr-4 bg-transparent text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 focus:outline-none text-base"
              aria-label="Search books"
            />
            <button
              onClick={() => query.trim() && navigate(`/student/browse?q=${encodeURIComponent(query)}`)}
              className="m-1.5 px-5 h-11 bg-primary-600 hover:bg-primary-500 text-white font-medium rounded-lg transition-colors"
            >
              Search
            </button>
          </div>

          {/* Autocomplete dropdown */}
          {open && results.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-dark-elevated rounded-xl shadow-xl border border-neutral-100 dark:border-slate-700 overflow-hidden z-50">
              {results.map(book => (
                <button
                  key={book.id}
                  onClick={() => { navigate(`/student/books/${book.id}`); setOpen(false); setQuery(''); }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-neutral-50 dark:hover:bg-slate-700 transition-colors text-left"
                >
                  <div className="w-8 h-10 rounded bg-neutral-100 dark:bg-slate-600 overflow-hidden shrink-0">
                    {book.cover_image && <img src={bookCoverUrl(book.cover_image, 80)} alt="" width={32} height={40} className="w-full h-full object-cover" loading="lazy" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-body-sm font-medium text-neutral-900 dark:text-slate-100 truncate">{book.title}</p>
                    <p className="text-caption text-neutral-500 dark:text-slate-400 truncate">{book.author} · {book.category}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {open && query.trim() && results.length === 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-dark-elevated rounded-xl shadow-xl border border-neutral-100 dark:border-slate-700 px-4 py-3 z-50">
              <p className="text-body-sm text-neutral-500 dark:text-slate-400">No books found for "{query}"</p>
            </div>
          )}
        </div>

        {/* CTA buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => { const el = document.getElementById('featured'); el?.scrollIntoView({ behavior: 'smooth' }); }}
            className="px-8 py-3 bg-white text-primary-600 font-semibold rounded-xl hover:bg-indigo-50 transition-colors shadow-md"
          >
            Explore Library →
          </button>
          <button
            onClick={() => navigate('/register')}
            className="px-8 py-3 border-2 border-white/60 text-white font-semibold rounded-xl hover:bg-white/10 transition-colors"
          >
            Get Started Free
          </button>
        </div>
      </div>
    </section>
  );
}
