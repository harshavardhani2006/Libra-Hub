import { useQuery } from '@tanstack/react-query';
import { Award, Lock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate } from '@/lib/dateUtils';
import { Skeleton } from '@/components/ui/Skeleton';
import type { BadgeType } from '@/types/database.types';

// ─── Badge definitions ────────────────────────────────────────────────────────

interface BadgeDef {
  type: BadgeType;
  label: string;
  icon: string;
  description: string;
  color: string;
  bgColor: string;
}

const BADGE_DEFS: BadgeDef[] = [
  {
    type: 'first_borrow',
    label: 'First Step',
    icon: '📖',
    description: 'Borrowed your first book',
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800',
  },
  {
    type: 'five_books',
    label: 'Bookworm',
    icon: '📚',
    description: 'Returned 5 books',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800',
  },
  {
    type: 'ten_books',
    label: 'Avid Reader',
    icon: '🎓',
    description: 'Returned 10 books',
    color: 'text-violet-700',
    bgColor: 'bg-violet-50 dark:bg-violet-900/30 border-violet-200 dark:border-violet-800',
  },
  {
    type: 'twenty_five_books',
    label: 'Top Reader',
    icon: '🏆',
    description: 'Returned 25 books',
    color: 'text-amber-700',
    bgColor: 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800',
  },
  {
    type: 'first_review',
    label: 'Critic',
    icon: '✍️',
    description: 'Submitted your first review',
    color: 'text-rose-700',
    bgColor: 'bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800',
  },
  {
    type: 'ten_likes',
    label: 'Loyal Fan',
    icon: '❤️',
    description: 'Liked 10 books',
    color: 'text-pink-700',
    bgColor: 'bg-pink-50 dark:bg-pink-900/30 border-pink-200 dark:border-pink-800',
  },
  {
    type: 'five_categories',
    label: 'Explorer',
    icon: '🌍',
    description: 'Read books from 5 categories',
    color: 'text-teal-700',
    bgColor: 'bg-teal-50 dark:bg-teal-900/30 border-teal-200 dark:border-teal-800',
  },
];

// ─── Progress calculation helpers ─────────────────────────────────────────────

interface Progress {
  current: number;
  target: number;
  label: string;
}

async function fetchBadgeProgress(userId: string): Promise<Record<BadgeType, Progress>> {
  const [returnedRes, reviewRes, likesRes, historyRes] = await Promise.all([
    supabase
      .from('borrow_transactions')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', userId)
      .eq('status', 'returned'),
    supabase
      .from('book_reviews')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', userId),
    supabase
      .from('book_likes')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', userId),
    supabase
      .from('reading_history')
      .select('book:books(category)')
      .eq('student_id', userId),
  ]);

  const returned = returnedRes.count ?? 0;
  const reviews = reviewRes.count ?? 0;
  const likes = likesRes.count ?? 0;
  const categories = new Set(
    (historyRes.data ?? [])
      .map((r: any) => r.book?.category)
      .filter(Boolean)
  ).size;

  return {
    first_borrow: { current: Math.min(returned, 1), target: 1, label: `${Math.min(returned, 1)} of 1 book returned` },
    five_books: { current: Math.min(returned, 5), target: 5, label: `${Math.min(returned, 5)} of 5 books returned` },
    ten_books: { current: Math.min(returned, 10), target: 10, label: `${Math.min(returned, 10)} of 10 books returned` },
    twenty_five_books: { current: Math.min(returned, 25), target: 25, label: `${Math.min(returned, 25)} of 25 books returned` },
    first_review: { current: Math.min(reviews, 1), target: 1, label: `${Math.min(reviews, 1)} of 1 review submitted` },
    ten_likes: { current: Math.min(likes, 10), target: 10, label: `${Math.min(likes, 10)} of 10 books liked` },
    five_categories: { current: Math.min(categories, 5), target: 5, label: `${Math.min(categories, 5)} of 5 categories explored` },
  };
}

// ─── Badge card ───────────────────────────────────────────────────────────────

function BadgeCard({
  def,
  earnedAt,
  progress,
}: {
  def: BadgeDef;
  earnedAt: string | undefined;
  progress: Progress | undefined;
}) {
  const earned = !!earnedAt;

  if (earned) {
    return (
      <div className={`relative rounded-xl border p-5 flex flex-col items-center text-center gap-3 shadow-sm transition-all hover:shadow-md ${def.bgColor}`}>
        {/* Earned checkmark */}
        <div className="absolute top-2.5 right-2.5">
          <div className="w-5 h-5 rounded-full bg-success-500 flex items-center justify-center">
            <svg viewBox="0 0 10 8" className="w-2.5 h-2.5 fill-white">
              <path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="text-5xl select-none">{def.icon}</div>
        <div>
          <p className={`font-display font-bold text-heading-sm ${def.color} dark:text-white mb-0.5`}>
            {def.label}
          </p>
          <p className="text-body-sm text-neutral-600 dark:text-slate-300">{def.description}</p>
        </div>
        <p className="text-caption text-neutral-400 dark:text-slate-500">
          Earned {formatDate(earnedAt!)}
        </p>
      </div>
    );
  }

  // Locked
  const pct = progress ? Math.round((progress.current / progress.target) * 100) : 0;

  return (
    <div className="relative rounded-xl border border-neutral-200 dark:border-slate-700 p-5 flex flex-col items-center text-center gap-3 bg-white dark:bg-dark-surface shadow-sm opacity-70">
      {/* Lock overlay */}
      <div className="absolute top-2.5 right-2.5">
        <Lock size={14} className="text-neutral-400 dark:text-slate-500" />
      </div>

      <div className="text-5xl select-none grayscale">{def.icon}</div>
      <div>
        <p className="font-display font-bold text-heading-sm text-neutral-500 dark:text-slate-400 mb-0.5">
          {def.label}
        </p>
        <p className="text-body-sm text-neutral-400 dark:text-slate-500">{def.description}</p>
      </div>

      {/* Progress bar */}
      {progress && (
        <div className="w-full">
          <div className="h-1.5 bg-neutral-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-400 rounded-full transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-caption text-neutral-400 dark:text-slate-500 mt-1">
            {progress.label}
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function BadgesPage() {
  const { user } = useAuth();

  const { data: earnedBadges, isLoading: badgesLoading } = useQuery({
    queryKey: ['badges', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('badges')
        .select('*')
        .eq('student_id', user!.id);
      return data ?? [];
    },
    enabled: !!user,
  });

  const { data: progress, isLoading: progressLoading } = useQuery({
    queryKey: ['badge-progress', user?.id],
    queryFn: () => fetchBadgeProgress(user!.id),
    enabled: !!user,
  });

  const isLoading = badgesLoading || progressLoading;

  const earnedMap = new Map(
    (earnedBadges ?? []).map((b: any) => [b.badge_type as BadgeType, b.earned_at as string])
  );

  const earnedCount = earnedMap.size;

  return (
    <div className="page-enter">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
          Achievement Badges
        </h1>
        <p className="text-body-md text-neutral-500 dark:text-slate-400 mt-1">
          {isLoading
            ? 'Loading...'
            : `${earnedCount} of ${BADGE_DEFS.length} badges earned`}
        </p>
      </div>

      {/* Summary bar */}
      {!isLoading && (
        <div className="mb-6 p-4 bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
            <Award size={24} className="text-amber-500" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-body-sm font-medium text-neutral-700 dark:text-slate-200">
                Progress
              </span>
              <span className="text-body-sm font-semibold text-neutral-900 dark:text-slate-100">
                {earnedCount}/{BADGE_DEFS.length}
              </span>
            </div>
            <div className="h-2 bg-neutral-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 rounded-full transition-all duration-700"
                style={{ width: `${(earnedCount / BADGE_DEFS.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Badge grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {/* Earned badges first */}
          {BADGE_DEFS.filter(d => earnedMap.has(d.type)).map(def => (
            <BadgeCard
              key={def.type}
              def={def}
              earnedAt={earnedMap.get(def.type)}
              progress={progress?.[def.type]}
            />
          ))}
          {/* Locked badges */}
          {BADGE_DEFS.filter(d => !earnedMap.has(d.type)).map(def => (
            <BadgeCard
              key={def.type}
              def={def}
              earnedAt={undefined}
              progress={progress?.[def.type]}
            />
          ))}
        </div>
      )}
    </div>
  );
}
