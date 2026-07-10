import { useState, useEffect, createContext, useContext, useCallback, type ReactNode } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextValue {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const icons: Record<ToastType, ReactNode> = {
  success: <CheckCircle size={18} className="text-success-500 shrink-0" />,
  error:   <XCircle size={18} className="text-danger-500 shrink-0" />,
  warning: <AlertTriangle size={18} className="text-warning-500 shrink-0" />,
  info:    <Info size={18} className="text-primary-500 shrink-0" />,
};

const borderColors: Record<ToastType, string> = {
  success: 'border-l-success-500',
  error:   'border-l-danger-500',
  warning: 'border-l-warning-500',
  info:    'border-l-primary-500',
};

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: () => void }) {
  const [hovered, setHovered] = useState(false);
  const duration = toast.type === 'error' ? 6000 : (toast.duration ?? 4000);

  useEffect(() => {
    if (hovered) return;
    const t = setTimeout(onRemove, duration);
    return () => clearTimeout(t);
  }, [hovered, duration, onRemove]);

  return (
    <div
      className={`
        flex items-start gap-3 w-full max-w-sm
        bg-white dark:bg-dark-elevated
        border border-neutral-100 dark:border-slate-700
        border-l-4 ${borderColors[toast.type]}
        rounded-lg shadow-lg p-4
        animate-slide-up
      `}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="alert"
      aria-live="polite"
    >
      {icons[toast.type]}
      <div className="flex-1 min-w-0">
        <p className="text-body-sm font-medium text-neutral-900 dark:text-slate-100">{toast.title}</p>
        {toast.message && (
          <p className="text-body-sm text-neutral-500 dark:text-slate-400 mt-0.5">{toast.message}</p>
        )}
      </div>
      <button
        onClick={onRemove}
        aria-label="Dismiss notification"
        className="p-0.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-slate-300 transition-colors shrink-0"
      >
        <X size={15} />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev.slice(-2), { ...toast, id }]); // max 3
  }, []);

  const success = useCallback((title: string, message?: string) => addToast({ type: 'success', title, message }), [addToast]);
  const error   = useCallback((title: string, message?: string) => addToast({ type: 'error',   title, message }), [addToast]);
  const warning = useCallback((title: string, message?: string) => addToast({ type: 'warning', title, message }), [addToast]);
  const info    = useCallback((title: string, message?: string) => addToast({ type: 'info',    title, message }), [addToast]);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, success, error, warning, info }}>
      {children}
      {/* Toast container */}
      <div
        className="fixed bottom-6 right-4 z-[100] flex flex-col gap-2 items-end"
        aria-live="polite"
      >
        {toasts.map(t => (
          <ToastItem key={t.id} toast={t} onRemove={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
