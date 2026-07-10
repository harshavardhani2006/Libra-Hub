/**
 * Full-page shimmer shown while a lazy-loaded route chunk is downloading.
 */
export function PageSkeleton() {
  return (
    <div
      className="min-h-screen w-full bg-neutral-100 dark:bg-slate-800 animate-pulse"
      aria-label="Loading page…"
      role="status"
    />
  );
}
