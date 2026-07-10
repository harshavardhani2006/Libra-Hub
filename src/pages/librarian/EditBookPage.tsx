import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/ui/Toast';
import { Spinner } from '@/components/ui/Spinner';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  BookForm,
  validateBookForm,
  type BookFormValues,
} from '@/features/librarian/books/BookForm';

export default function EditBookPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  const [values, setValues] = useState<BookFormValues | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof BookFormValues, string>>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const { data: book, isLoading } = useQuery({
    queryKey: ['book-edit', id],
    queryFn: async () => {
      const { data } = await supabase.from('books').select('*').eq('id', id!).single();
      return data;
    },
    enabled: !!id,
  });

  useEffect(() => {
    if (!book) return;
    setValues({
      title: book.title ?? '',
      author: book.author ?? '',
      publisher: book.publisher ?? '',
      isbn: book.isbn ?? '',
      category: book.category ?? 'Programming',
      language: book.language ?? 'English',
      pages: book.pages ? String(book.pages) : '',
      total_copies: String(book.total_copies ?? 1),
      available_copies: String(book.available_copies ?? 0),
      description: book.description ?? '',
      summary: book.summary ?? '',
      cover_image: book.cover_image ?? null,
      coverFile: null,
    });
  }, [book]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!values || !id) return;

    const errs = validateBookForm(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    let coverUrl: string | null = values.cover_image;

    if (values.coverFile) {
      setUploading(true);
      const ext = values.coverFile.name.split('.').pop();
      const path = `${id}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('book-covers')
        .upload(path, values.coverFile, { upsert: true });
      setUploading(false);
      if (upErr) { toastError('Cover upload failed', upErr.message); setSaving(false); return; }
      const { data: urlData } = supabase.storage.from('book-covers').getPublicUrl(path);
      coverUrl = urlData.publicUrl;
    }

    const newCopies = parseInt(values.total_copies);
    const newAvailable = parseInt(values.available_copies);

    const { error } = await supabase.from('books').update({
      title: values.title.trim(),
      author: values.author.trim(),
      publisher: values.publisher || null,
      isbn: values.isbn || null,
      category: values.category,
      language: values.language,
      pages: values.pages ? parseInt(values.pages) : null,
      total_copies: newCopies,
      available_copies: Math.min(newAvailable, newCopies),
      description: values.description || null,
      summary: values.summary || null,
      cover_image: coverUrl,
    }).eq('id', id);

    setSaving(false);
    if (error) { toastError('Save failed', error.message); return; }
    success('Book updated.');
    queryClient.invalidateQueries({ queryKey: ['librarian-books'] });
    queryClient.invalidateQueries({ queryKey: ['book', id] });
    navigate('/librarian/books');
  };

  return (
    <div className="page-enter max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-slate-700 transition-colors text-neutral-500 dark:text-slate-400"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
          Edit Book
        </h1>
      </div>

      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6 lg:p-8">
        {isLoading || !values ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <BookForm
              values={values}
              onChange={setValues}
              errors={errors}
              uploading={uploading}
            />

            <div className="flex gap-3 mt-8 pt-6 border-t border-neutral-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => navigate('/librarian/books')}
                className="flex-1 h-11 border border-neutral-300 dark:border-slate-600 rounded-lg text-body-md text-neutral-700 dark:text-slate-300 font-medium hover:bg-neutral-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 h-11 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-body-md font-medium disabled:opacity-60 flex items-center justify-center gap-2 transition-all active:scale-[0.97]"
              >
                {saving ? <><Spinner size="sm" /> Saving…</> : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
