import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, Edit2, Trash2, BookOpen } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { TableRowSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import type { Book } from '@/types/database.types';

const PAGE_SIZE = 20;

async function fetchBooks(q: string, page: number) {
  let query = supabase.from('books').select('*', { count: 'exact' });
  if (q) query = query.or(`title.ilike.%${q}%,author.ilike.%${q}%,isbn.ilike.%${q}%`);
  query = query.order('created_at', { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const { data, count } = await query;
  return { data: data ?? [], count: count ?? 0 };
}

async function checkDeleteEligibility(bookId: string) {
  const [txns, reqs, resv] = await Promise.all([
    supabase.from('borrow_transactions').select('id', { count: 'exact', head: true }).eq('book_id', bookId).in('status', ['active', 'overdue', 'return_requested', 'renewal_requested']),
    supabase.from('borrow_requests').select('id', { count: 'exact', head: true }).eq('book_id', bookId).eq('status', 'pending'),
    supabase.from('reservations').select('id', { count: 'exact', head: true }).eq('book_id', bookId).in('status', ['waiting', 'available']),
  ]);
  return { transactions: txns.count ?? 0, requests: reqs.count ?? 0, reservations: resv.count ?? 0 };
}

function getStatusBadge(book: Book) {
  if (book.available_copies === 0) return <Badge variant="danger">Out of Stock</Badge>;
  if (book.available_copies <= 2) return <Badge variant="warning">Low Stock</Badge>;
  return <Badge variant="success">Available</Badge>;
}

export default function BooksPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Book | null>(null);
  const [deleteBlocking, setDeleteBlocking] = useState<{ transactions: number; requests: number; reservations: number } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['librarian-books', q, page],
    queryFn: () => fetchBooks(q, page),
    staleTime: 30_000,
  });

  const totalPages = Math.ceil((data?.count ?? 0) / PAGE_SIZE);

  const handleDeleteClick = async (book: Book) => {
    setDeleteTarget(book);
    const blocking = await checkDeleteEligibility(book.id);
    const hasBlocking = blocking.transactions > 0 || blocking.requests > 0 || blocking.reservations > 0;
    if (hasBlocking) {
      setDeleteBlocking(blocking);
    } else {
      setDeleteBlocking(null);
      setConfirmOpen(true);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    // Remove cover from storage if exists
    if (deleteTarget.cover_image) {
      const path = deleteTarget.cover_image.split('/book-covers/')[1];
      if (path) await supabase.storage.from('book-covers').remove([path]);
    }
    const { error } = await supabase.from('books').delete().eq('id', deleteTarget.id);
    setDeleting(false);
    setConfirmOpen(false);
    setDeleteTarget(null);
    if (error) { toastError('Delete failed', error.message); return; }
    success('Book deleted.');
    queryClient.invalidateQueries({ queryKey: ['librarian-books'] });
  };

  return (
    <div className="page-enter">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">Books</h1>
        <Link
          to="/librarian/books/add"
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-body-sm font-medium transition-colors"
        >
          <Plus size={16} /> Add New Book
        </Link>
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
        <input
          value={q}
          onChange={e => { setQ(e.target.value); setPage(1); }}
          placeholder="Search by title, author, or ISBN..."
          className="w-full h-11 pl-10 pr-4 rounded-lg border border-neutral-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-body-md text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-primary-500"
        />
      </div>

      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-body-sm">
            <thead className="bg-neutral-50 dark:bg-slate-800 border-b border-neutral-100 dark:border-slate-700">
              <tr>
                {['Cover','Title','Author','Category','ISBN','Copies','Available','Status','Actions'].map(h => (
                  <th key={h} className="text-left py-3 px-4 text-label font-medium text-neutral-500 dark:text-slate-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => <TableRowSkeleton key={i} cols={9} />)
                : data?.data.length === 0
                ? (
                  <tr>
                    <td colSpan={9} className="py-16 text-center">
                      <BookOpen size={40} className="text-neutral-200 dark:text-slate-600 mx-auto mb-3" />
                      <p className="text-body-md text-neutral-500 dark:text-slate-400">No books found</p>
                    </td>
                  </tr>
                )
                : data?.data.map((book: Book) => (
                  <tr key={book.id} className="border-b border-neutral-50 dark:border-slate-800 hover:bg-neutral-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="w-9 h-12 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden">
                        {book.cover_image
                          ? <img src={book.cover_image} alt="" className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center"><BookOpen size={14} className="text-neutral-300" /></div>
                        }
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-neutral-900 dark:text-slate-100 max-w-[200px]">
                      <p className="truncate">{book.title}</p>
                    </td>
                    <td className="py-3 px-4 text-neutral-600 dark:text-slate-300 whitespace-nowrap">{book.author}</td>
                    <td className="py-3 px-4">
                      <Badge variant="info">{book.category}</Badge>
                    </td>
                    <td className="py-3 px-4 text-neutral-500 dark:text-slate-400 font-mono text-[12px]">{book.isbn ?? '—'}</td>
                    <td className="py-3 px-4 text-center text-neutral-700 dark:text-slate-300">{book.total_copies}</td>
                    <td className="py-3 px-4 text-center text-neutral-700 dark:text-slate-300">{book.available_copies}</td>
                    <td className="py-3 px-4">{getStatusBadge(book)}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/librarian/books/edit/${book.id}`)}
                          className="p-1.5 text-neutral-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-slate-700 rounded transition-colors"
                          aria-label="Edit book"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(book)}
                          className="p-1.5 text-neutral-400 hover:text-danger-500 hover:bg-danger-100 dark:hover:bg-red-900/20 rounded transition-colors"
                          aria-label="Delete book"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex justify-center py-4 border-t border-neutral-100 dark:border-slate-700">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Blocking modal */}
      <Modal open={!!deleteBlocking} onClose={() => { setDeleteBlocking(null); setDeleteTarget(null); }} title="Cannot Delete Book">
        <div className="space-y-3">
          <p className="text-body-md text-neutral-700 dark:text-slate-200">
            <strong>"{deleteTarget?.title}"</strong> cannot be deleted because:
          </p>
          <ul className="list-disc list-inside space-y-1 text-body-sm text-danger-600 dark:text-red-400">
            {(deleteBlocking?.transactions ?? 0) > 0 && <li>{deleteBlocking?.transactions} active borrow transaction(s)</li>}
            {(deleteBlocking?.requests ?? 0) > 0 && <li>{deleteBlocking?.requests} pending borrow request(s)</li>}
            {(deleteBlocking?.reservations ?? 0) > 0 && <li>{deleteBlocking?.reservations} active reservation(s)</li>}
          </ul>
          <p className="text-body-sm text-neutral-500 dark:text-slate-400">Please resolve all records before deleting this book.</p>
          <button onClick={() => { setDeleteBlocking(null); setDeleteTarget(null); }} className="w-full h-10 mt-2 border border-neutral-300 dark:border-slate-600 rounded-lg text-body-sm text-neutral-700 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-700 transition-colors">
            Close
          </button>
        </div>
      </Modal>

      {/* Confirm delete modal */}
      <Modal open={confirmOpen} onClose={() => { setConfirmOpen(false); setDeleteTarget(null); }} title="Confirm Deletion">
        <div className="space-y-4">
          <p className="text-body-md text-neutral-700 dark:text-slate-200">
            Are you sure you want to delete <strong>"{deleteTarget?.title}"</strong>? This action cannot be undone.
          </p>
          <div className="flex gap-3">
            <button onClick={() => { setConfirmOpen(false); setDeleteTarget(null); }} className="flex-1 h-10 border border-neutral-300 dark:border-slate-600 rounded-lg text-body-sm text-neutral-700 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-700 transition-colors">
              Cancel
            </button>
            <button onClick={handleConfirmDelete} disabled={deleting} className="flex-1 h-10 bg-danger-500 hover:bg-danger-600 text-white rounded-lg text-body-sm font-medium disabled:opacity-60 flex items-center justify-center gap-2 transition-colors">
              {deleting ? <><Spinner size="sm" /> Deleting…</> : 'Delete Book'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
