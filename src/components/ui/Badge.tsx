import { type ReactNode } from 'react';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-success-100 text-success-700 dark:bg-green-900/30 dark:text-green-400',
  warning: 'bg-warning-100 text-warning-700 dark:bg-amber-900/30 dark:text-amber-400',
  danger:  'bg-danger-100 text-danger-700 dark:bg-red-900/30 dark:text-red-400',
  info:    'bg-primary-100 text-primary-600 dark:bg-indigo-900/30 dark:text-indigo-400',
  neutral: 'bg-neutral-100 text-neutral-700 dark:bg-slate-700 dark:text-slate-300',
};

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center gap-1 h-[22px] px-2.5 rounded-full
        text-label font-medium whitespace-nowrap
        ${variantClasses[variant]}
        ${className}
      `}
    >
      {children}
    </span>
  );
}
