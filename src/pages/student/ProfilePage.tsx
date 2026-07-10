import { useState, useRef, type ChangeEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Lock, Upload, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { Spinner } from '@/components/ui/Spinner';

async function fetchStats(userId: string) {
  const [total, completed, active, reserved, favs, reviews] = await Promise.all([
    supabase.from('borrow_transactions').select('id', { count: 'exact', head: true }).eq('student_id', userId),
    supabase.from('borrow_transactions').select('id', { count: 'exact', head: true }).eq('student_id', userId).eq('status', 'returned'),
    supabase.from('borrow_transactions').select('id', { count: 'exact', head: true }).eq('student_id', userId).in('status', ['active', 'renewal_requested', 'return_requested']),
    supabase.from('reservations').select('id', { count: 'exact', head: true }).eq('student_id', userId).in('status', ['waiting', 'available']),
    supabase.from('favorites').select('id', { count: 'exact', head: true }).eq('student_id', userId),
    supabase.from('book_reviews').select('rating').eq('student_id', userId),
  ]);
  const avgRating = reviews.data && reviews.data.length > 0
    ? reviews.data.reduce((s: number, r: any) => s + r.rating, 0) / reviews.data.length : 0;
  return {
    total: total.count ?? 0,
    completed: completed.count ?? 0,
    active: active.count ?? 0,
    reserved: reserved.count ?? 0,
    favorites: favs.count ?? 0,
    reviews: reviews.data?.length ?? 0,
    avgRating: avgRating.toFixed(1),
  };
}

export default function StudentProfilePage() {
  const { user, profile } = useAuth();
  const { success, error: toastError } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [form, setForm] = useState({
    full_name: profile?.full_name ?? '',
    department: profile?.department ?? '',
    academic_year: profile?.academic_year ?? '',
    phone_number: profile?.phone_number ?? '',
  });

  const { data: stats } = useQuery({
    queryKey: ['student-stats-profile', user?.id],
    queryFn: () => fetchStats(user!.id),
    enabled: !!user,
  });

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 5 * 1024 * 1024) { toastError('File too large', 'Max 5MB allowed.'); return; }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = ev => setPreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    const ext = file.name.split('.').pop();
    const path = `${user.id}/avatar.${ext}`;
    const { error: upErr } = await supabase.storage.from('profile-pictures').upload(path, file, { upsert: true });
    if (upErr) { toastError('Upload failed', upErr.message); setUploading(false); return; }

    const { data: urlData } = supabase.storage.from('profile-pictures').getPublicUrl(path);
    await supabase.from('profiles').update({ profile_image: urlData.publicUrl }).eq('id', user.id);
    setUploading(false);
    success('Profile picture updated!');
  };

  const handleSave = async () => {
    if (!user) return;
    if (form.full_name.trim().length < 2) { toastError('Invalid name', 'Full name must be at least 2 characters.'); return; }
    setSaving(true);
    const { error: saveErr } = await supabase.from('profiles').update({ ...form }).eq('id', user.id);
    setSaving(false);
    if (saveErr) { toastError('Save failed', saveErr.message); return; }
    success('Profile updated successfully.');
    setEditing(false);
  };

  const STATS_GRID = [
    { label: 'Total Borrowed', value: stats?.total ?? 0 },
    { label: 'Completed Reads', value: stats?.completed ?? 0 },
    { label: 'Active Borrowings', value: stats?.active ?? 0 },
    { label: 'Reserved Books', value: stats?.reserved ?? 0 },
    { label: 'Favorite Books', value: stats?.favorites ?? 0 },
    { label: 'Reviews Submitted', value: stats?.reviews ?? 0 },
    { label: 'Avg Rating Given', value: stats?.avgRating ?? '—' },
  ];

  return (
    <div className="page-enter max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">My Profile</h1>
        {!editing
          ? <button onClick={() => setEditing(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-body-sm font-medium hover:bg-primary-500 transition-colors">Edit Profile</button>
          : <button onClick={() => setEditing(false)} className="px-4 py-2 border border-neutral-300 dark:border-slate-600 text-neutral-700 dark:text-slate-300 rounded-lg text-body-sm font-medium hover:bg-neutral-50 dark:hover:bg-slate-700 transition-colors">Cancel</button>
        }
      </div>

      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6 mb-6">
        {/* Avatar */}
        <div className="flex items-center gap-5 mb-6">
          <div className="relative">
            <Avatar
              src={preview ?? profile?.profile_image}
              name={profile?.full_name}
              size="xl"
            />
            {editing && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center shadow hover:bg-primary-500 transition-colors"
                aria-label="Upload profile picture"
              >
                {uploading ? <Spinner size="sm" /> : <Upload size={14} />}
              </button>
            )}
          </div>
          <div>
            <p className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100">{profile?.full_name}</p>
            <p className="text-body-sm text-neutral-500 dark:text-slate-400 capitalize">{profile?.role}</p>
            {preview && editing && (
              <button onClick={() => setPreview(null)} className="flex items-center gap-1 text-caption text-danger-500 mt-1 hover:underline">
                <X size={11} /> Remove new photo
              </button>
            )}
          </div>
        </div>

        <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFileChange} />

        {/* Form fields */}
        <div className="space-y-4">
          <Input
            label="Full Name"
            value={form.full_name}
            onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
            disabled={!editing}
            required
          />
          <div>
            <label className="block text-label font-medium text-neutral-700 dark:text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <input
                value={profile?.email ?? ''}
                disabled
                className="w-full h-11 px-4 pr-10 rounded-md border-[1.5px] border-neutral-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-900 text-neutral-400 dark:text-slate-500 cursor-not-allowed"
              />
              <Lock size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-300 dark:text-slate-600" />
            </div>
          </div>
          <Input
            label="Department"
            value={form.department}
            onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
            disabled={!editing}
            placeholder="e.g. Computer Science"
          />
          <Input
            label="Academic Year"
            value={form.academic_year}
            onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))}
            disabled={!editing}
            placeholder="e.g. Year 2"
          />
          <Input
            label="Phone Number"
            value={form.phone_number}
            onChange={e => setForm(f => ({ ...f, phone_number: e.target.value }))}
            disabled={!editing}
            type="tel"
            placeholder="+1 (555) 000-0000"
          />
        </div>

        {editing && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="mt-6 w-full h-11 bg-primary-600 hover:bg-primary-500 text-white font-medium rounded-lg transition-all active:scale-[0.97] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {saving ? <><Spinner size="sm" /> Saving…</> : 'Save Changes'}
          </button>
        )}
      </div>

      {/* Reading stats */}
      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm p-6">
        <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100 mb-5">
          Reading Statistics
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {STATS_GRID.map(s => (
            <div key={s.label} className="text-center p-4 rounded-xl bg-neutral-50 dark:bg-slate-800">
              <p className="font-display font-bold text-2xl text-neutral-900 dark:text-slate-100 mb-1">{s.value}</p>
              <p className="text-body-sm text-neutral-500 dark:text-slate-400">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
