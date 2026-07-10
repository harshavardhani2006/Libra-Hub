import { useState, useRef, type ChangeEvent } from 'react';
import { X, BookOpen } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';

export const CATEGORIES = ['Programming','Fiction','Self Help','Finance','Engineering','History','Science','Design'];
export const LANGUAGES = ['English','Spanish','French','German','Arabic','Hindi','Chinese','Japanese'];

export interface BookFormValues {
  title: string;
  author: string;
  publisher: string;
  isbn: string;
  category: string;
  language: string;
  pages: string;
  total_copies: string;
  available_copies: string;
  description: string;
  summary: string;
  cover_image: string | null;
  coverFile: File | null;
}

export const defaultForm: BookFormValues = {
  title: '', author: '', publisher: '', isbn: '',
  category: 'Programming', language: 'English',
  pages: '', total_copies: '1', available_copies: '1',
  description: '', summary: '',
  cover_image: null, coverFile: null,
};

interface BookFormProps {
  values: BookFormValues;
  onChange: (values: BookFormValues) => void;
  errors: Partial<Record<keyof BookFormValues, string>>;
  uploading?: boolean;
}

export function BookForm({ values, onChange, errors, uploading }: BookFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(values.cover_image ?? null);

  const set = (k: keyof BookFormValues, v: string | File | null) =>
    onChange({ ...values, [k]: v } as BookFormValues);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    onChange({ ...values, coverFile: file });
  };

  const removeFile = () => {
    setPreview(null);
    onChange({ ...values, coverFile: null, cover_image: null });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Left column */}
      <div className="space-y-5">
        {/* Cover upload */}
        <div>
          <label className="block text-label font-medium text-neutral-700 dark:text-slate-300 mb-1.5">Cover Image</label>
          {preview ? (
            <div className="flex items-start gap-4 p-4 border border-neutral-200 dark:border-slate-600 rounded-xl">
              <img src={preview} alt="Cover preview" className="w-20 h-28 object-cover rounded-lg shadow" />
              <div className="flex-1 min-w-0">
                <p className="text-body-sm text-neutral-700 dark:text-slate-200 truncate">
                  {values.coverFile?.name ?? 'Current cover'}
                </p>
                {values.coverFile && (
                  <p className="text-caption text-neutral-400 dark:text-slate-500 mt-0.5">
                    {(values.coverFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                )}
                {uploading && (
                  <div className="flex items-center gap-2 mt-2 text-caption text-primary-600 dark:text-primary-400">
                    <Spinner size="sm" /> Uploading…
                  </div>
                )}
              </div>
              <button onClick={removeFile} className="p-1 text-neutral-400 hover:text-danger-500 transition-colors" aria-label="Remove cover">
                <X size={16} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-neutral-300 dark:border-slate-600 rounded-xl p-6 hover:border-primary-400 hover:bg-primary-50 dark:hover:bg-slate-700/50 transition-all flex flex-col items-center gap-2 text-neutral-500 dark:text-slate-400"
            >
              <BookOpen size={28} className="text-neutral-300 dark:text-slate-500" />
              <span className="text-body-sm font-medium">Drag & drop or click to upload</span>
              <span className="text-caption">JPG, JPEG, PNG, WEBP — max 5MB</span>
            </button>
          )}
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />
        </div>

        <Input label="Title" value={values.title} onChange={e => set('title', e.target.value)} error={errors.title} required />
        <Input label="Author" value={values.author} onChange={e => set('author', e.target.value)} error={errors.author} required />
        <Input label="Publisher" value={values.publisher} onChange={e => set('publisher', e.target.value)} />
        <Input label="ISBN" value={values.isbn} onChange={e => set('isbn', e.target.value)} />
      </div>

      {/* Right column */}
      <div className="space-y-5">
        <Select
          label="Category"
          value={values.category}
          onChange={e => set('category', e.target.value)}
          options={CATEGORIES.map(c => ({ value: c, label: c }))}
          required
        />
        <Select
          label="Language"
          value={values.language}
          onChange={e => set('language', e.target.value)}
          options={LANGUAGES.map(l => ({ value: l, label: l }))}
        />
        <Input label="Pages" type="number" value={values.pages} onChange={e => set('pages', e.target.value)} helperText="Optional" />
        <Input label="Total Copies" type="number" value={values.total_copies} onChange={e => set('total_copies', e.target.value)} error={errors.total_copies} required helperText="Total physical copies owned" />
        <Input
          label="Available Copies"
          type="number"
          value={values.available_copies}
          onChange={e => set('available_copies', e.target.value)}
          error={errors.available_copies}
          required
          helperText="Copies currently on shelf (reduce if lost/damaged)"
        />
        <Textarea
          label="Description"
          value={values.description}
          onChange={e => set('description', e.target.value)}
          maxLength={500}
          charCount
          placeholder="Short description (max 500 chars)"
        />
        <Textarea
          label="Summary"
          value={values.summary}
          onChange={e => set('summary', e.target.value)}
          maxLength={2000}
          charCount
          placeholder="Full summary (max 2000 chars)"
          className="min-h-[140px]"
        />
      </div>
    </div>
  );
}

export function validateBookForm(values: BookFormValues): Partial<Record<keyof BookFormValues, string>> {
  const errors: Partial<Record<keyof BookFormValues, string>> = {};
  if (!values.title.trim() || values.title.trim().length < 2) errors.title = 'Title must be at least 2 characters.';
  if (!values.author.trim() || values.author.trim().length < 2) errors.author = 'Author must be at least 2 characters.';
  const copies = parseInt(values.total_copies);
  if (isNaN(copies) || copies < 1) errors.total_copies = 'At least 1 copy required.';
  const available = parseInt(values.available_copies);
  if (isNaN(available) || available < 0) errors.available_copies = 'Cannot be negative.';
  if (!isNaN(copies) && !isNaN(available) && available > copies) errors.available_copies = 'Cannot exceed total copies.';
  return errors;
}
