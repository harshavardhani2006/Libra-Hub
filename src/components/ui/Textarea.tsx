import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { AlertCircle } from 'lucide-react';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  charCount?: boolean;
  maxLength?: number;
  fullWidth?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, helperText, charCount, maxLength, fullWidth = true, className = '', id, value, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
    const currentLength = typeof value === 'string' ? value.length : 0;

    return (
      <div className={`flex flex-col gap-1.5 ${fullWidth ? 'w-full' : ''}`}>
        {label && (
          <label htmlFor={inputId} className="text-label font-medium text-neutral-700 dark:text-slate-300">
            {label}
            {props.required && <span className="text-danger-500 ml-1">*</span>}
          </label>
        )}

        <textarea
          ref={ref}
          id={inputId}
          value={value}
          maxLength={maxLength}
          aria-invalid={!!error}
          className={`
            w-full rounded-md border-[1.5px] px-4 py-3 min-h-[100px] resize-y
            bg-white dark:bg-slate-800
            text-body-md text-neutral-900 dark:text-slate-100
            placeholder:text-neutral-400 dark:placeholder:text-slate-500
            focus:outline-none focus:ring-[3px]
            transition-colors duration-150
            disabled:opacity-60 disabled:cursor-not-allowed
            ${error
              ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-100'
              : 'border-neutral-300 dark:border-slate-600 focus:border-primary-500 focus:ring-primary-100 dark:focus:ring-primary-400/20'}
            ${className}
          `}
          {...props}
        />

        <div className="flex justify-between items-center">
          <div>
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
          {charCount && maxLength && (
            <p className={`text-caption ml-auto ${currentLength >= maxLength ? 'text-danger-500' : 'text-neutral-400 dark:text-slate-500'}`}>
              {currentLength}/{maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
