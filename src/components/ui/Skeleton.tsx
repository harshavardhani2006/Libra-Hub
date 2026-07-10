interface SkeletonProps {
  className?: string;
  variant?: 'rect' | 'circle' | 'text';
  width?: string;
  height?: string;
}

export function Skeleton({ className = '', variant = 'rect', width, height }: SkeletonProps) {
  return (
    <div
      className={`
        skeleton-shimmer
        ${variant === 'circle' ? 'rounded-full' : variant === 'text' ? 'rounded h-4' : 'rounded-md'}
        bg-neutral-200 dark:bg-slate-700
        ${className}
      `}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

/** Polished shimmer variant — uses a translucent sweep over a base colour */
export function SkeletonShimmer({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden bg-neutral-100 dark:bg-slate-700 rounded ${className}`}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 -translate-x-full animate-shimmer-slide
                   bg-gradient-to-r from-transparent via-white/30 dark:via-white/10 to-transparent"
      />
    </div>
  );
}

/** Notification skeleton: avatar circle + 2 text lines */
export function NotificationSkeleton() {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <SkeletonShimmer className="w-8 h-8 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <SkeletonShimmer className="h-3.5 w-3/4" />
        <SkeletonShimmer className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export function BookCardSkeleton() {
  return (
    <div className="rounded-xl overflow-hidden border border-neutral-100 dark:border-slate-700 bg-white dark:bg-dark-surface">
      <Skeleton className="w-full h-48" />
      <div className="p-4 space-y-3">
        <div className="flex justify-between">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-5 w-16" />
        </div>
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-9 w-full mt-2" />
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-xl border border-neutral-100 dark:border-slate-700 bg-white dark:bg-dark-surface p-5">
      <div className="flex justify-between items-start mb-3">
        <Skeleton variant="circle" className="w-10 h-10" />
        <Skeleton className="h-4 w-16" />
      </div>
      <Skeleton className="h-8 w-20 mb-2" />
      <Skeleton className="h-4 w-28" />
    </div>
  );
}

export function TableRowSkeleton({ cols = 5 }: { cols?: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton className="h-4 w-full" />
        </td>
      ))}
    </tr>
  );
}
