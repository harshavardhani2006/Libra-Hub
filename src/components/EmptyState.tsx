import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary';
  };
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center text-center py-14 px-6 ${className}`}>
      <div className="w-16 h-16 rounded-2xl bg-neutral-100 dark:bg-slate-800 flex items-center justify-center mb-4 text-neutral-400 dark:text-slate-500">
        {icon}
      </div>
      <h3 className="font-display font-semibold text-heading-sm text-neutral-700 dark:text-slate-200 mb-1">
        {title}
      </h3>
      {description && (
        <p className="text-body-sm text-neutral-500 dark:text-slate-400 mb-5 max-w-xs">
          {description}
        </p>
      )}
      {action && (
        <Button
          variant={action.variant ?? 'primary'}
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}
