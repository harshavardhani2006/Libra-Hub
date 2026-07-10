import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/ui/Toast';
import { Spinner } from '@/components/ui/Spinner';
import { BookForm, defaultForm, validateBookForm, type BookFormValues } from '@/features/librarian/books/BookForm';

export default function AddBookPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();
  const [values, setValues] = useState<BookFormValues>(defaultForm);
  const [errors, setErrors] = useState<Partial<Record<keyof BookFormValues, string>>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateBookForm(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    let coverUrl: string | null = null;

    if (values.coverFile) {
      setUploading(true);
      const ext = values.coverFile.name.split('.').pop();
      const path = `${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('book-covers').upload(path, values.coverFile);
      setUploading(false);
      if (upErr) { toastError('Cover upload failed', upErr.message); setSaving(false); return; }
      const { data: urlData } = supabase.storage.from('book-covers').getPublicUrl(path);
      coverUrl = urlData.publicUrl;
    }

    const copies = parseInt(values.total_copies);
    const available = Math.min(parseInt(values.available_copies) || copies, copies);
    const { error } = await supabase.from('books').insert({
      title: values.title.trim(),
      author: values.author.trim(),
      publisher: values.publisher || null,
      isbn: values.isbn || null,
      category: values.category,
      language: values.language,
      pages: values.pages ? parseInt(values.pages) : null,
      total_copies: copies,
      available_copies: available,
      description: values.description || null,
      summary: values.summary || null,
      cover_image: coverUrl,
    });

    setSaving(false);
    if (error) { toastError('Failed to add book', error.message); return; }
    success('Book added successfully.');
    queryClient.invalidateQueries({ queryKey: ['librarian-books'] });
    navigate('/librarian/books');
  };

  return (
    <div className="page-enter max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-slate-700 transition-colors text-neutral-500 dark:text-slate-400">
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">Add New Book</h1>
      </div>

      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6 lg:p-8">
        <form onSubmit={handleSubmit} noValidate>
          <BookForm values={values} onChange={setValues} errors={errors} uploading={uploading} />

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
              {saving ? <><Spinner size="sm" /> Adding Book…</> : 'Add Book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
