import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  showClose?: boolean;
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

export function Modal({ open, onClose, title, children, size = 'md', showClose = true }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      const el = panelRef.current?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      el?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    /* Full-screen overlay, perfectly centered, no page scroll */
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-28 pb-4 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Panel — takes up at most 90% of the viewport height, scrolls internally */}
      <div
        ref={panelRef}
        className={`
          relative w-full ${sizeClasses[size]}
          bg-white dark:bg-dark-elevated
          rounded-xl shadow-xl
          flex flex-col
          max-h-[90vh]
        `}
      >
        {/* Sticky header */}
        {(title || showClose) && (
          <div className="flex items-center justify-between px-6 pt-5 pb-3 shrink-0 border-b border-neutral-100 dark:border-slate-700">
            {title && (
              <h2
                id="modal-title"
                className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100"
              >
                {title}
              </h2>
            )}
            {showClose && (
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="ml-auto p-1.5 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-slate-200 hover:bg-neutral-100 dark:hover:bg-slate-700 transition-colors"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}

        {/* Scrollable body — this part scrolls if content overflows */}
        <div className="overflow-y-auto flex-1 px-6 py-5">
          {children}
        </div>
      </div>
    </div>
  );
}
