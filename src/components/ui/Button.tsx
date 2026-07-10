import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-600 text-white hover:bg-primary-500 hover:shadow-md active:scale-[0.97] disabled:bg-neutral-200 disabled:text-neutral-400',
  secondary:
    'bg-transparent text-primary-600 border border-primary-600 hover:bg-primary-50 dark:hover:bg-slate-800 active:scale-[0.97] disabled:border-neutral-300 disabled:text-neutral-400',
  danger:
    'bg-danger-500 text-white hover:bg-danger-600 active:scale-[0.97] disabled:bg-neutral-200 disabled:text-neutral-400',
  ghost:
    'bg-transparent text-neutral-700 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-700 active:scale-[0.97] disabled:text-neutral-400',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-body-sm gap-1.5',
  md: 'h-11 px-5 text-body-md gap-2',
  lg: 'h-12 px-6 text-body-lg gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  children,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      disabled={isDisabled}
      className={`
        inline-flex items-center justify-center font-medium rounded-md
        transition-all duration-150
        focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2
        disabled:cursor-not-allowed disabled:opacity-60
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {loading ? (
        <Spinner size="sm" className="text-current" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      {children}
      {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
}
