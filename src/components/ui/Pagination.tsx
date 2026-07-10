import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: (number | '...')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push('...');
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push('...');
    pages.push(totalPages);
  }

  const btn = (label: React.ReactNode, p: number, disabled = false, active = false) => (
    <button
      key={`${label}-${p}`}
      onClick={() => !disabled && onPageChange(p)}
      disabled={disabled}
      className={`
        min-w-[36px] h-9 px-2 rounded-md text-body-sm font-medium
        transition-colors duration-150
        focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-1
        ${active
          ? 'bg-primary-600 text-white'
          : 'text-neutral-700 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-700'}
        ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
      `}
    >
      {label}
    </button>
  );

  return (
    <nav className="flex items-center gap-1" aria-label="Pagination">
      {btn(<ChevronLeft size={16} />, page - 1, page <= 1)}
      {pages.map((p, i) =>
        p === '...'
          ? <span key={`ellipsis-${i}`} className="px-2 text-neutral-400">…</span>
          : btn(p, p as number, false, p === page)
      )}
      {btn(<ChevronRight size={16} />, page + 1, page >= totalPages)}
    </nav>
  );
}
