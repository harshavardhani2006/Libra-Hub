import { forwardRef, type SelectHTMLAttributes } from 'react';
import { ChevronDown, AlertCircle } from 'lucide-react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  helperText?: string;
  fullWidth?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, options, placeholder, error, helperText, fullWidth = true, className = '', id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className={`flex flex-col gap-1.5 ${fullWidth ? 'w-full' : ''}`}>
        {label && (
          <label htmlFor={inputId} className="text-label font-medium text-neutral-700 dark:text-slate-300">
            {label}
            {props.required && <span className="text-danger-500 ml-1">*</span>}
          </label>
        )}

        <div className="relative">
          <select
            ref={ref}
            id={inputId}
            aria-invalid={!!error}
            className={`
              appearance-none h-11 w-full rounded-md border-[1.5px] px-4 pr-10
              bg-white dark:bg-slate-800
              text-body-md text-neutral-900 dark:text-slate-100
              focus:outline-none focus:ring-[3px]
              transition-colors duration-150
              disabled:opacity-60 disabled:cursor-not-allowed
              ${error
                ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-100'
                : 'border-neutral-300 dark:border-slate-600 focus:border-primary-500 focus:ring-primary-100 dark:focus:ring-primary-400/20'}
              ${className}
            `}
            {...props}
          >
            {placeholder && <option value="">{placeholder}</option>}
            {options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <ChevronDown
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-slate-500 pointer-events-none"
          />
        </div>

        {error && (
          <p className="flex items-center gap-1 text-body-sm text-danger-600 dark:text-red-400">
            <AlertCircle size={13} />
            {error}
          </p>
        )}
        {!error && helperText && (
          <p className="text-body-sm text-neutral-500 dark:text-slate-400">{helperText}</p>
        )}
      </div>
    );
  }
);
Select.displayName = 'Select';
