/**
 * Shared notification page content — used by both student and librarian
 * notification pages. Manages its own tab state and "load more" pagination
 * on top of the NotificationContext.
 */
import { useState, useEffect } from 'react';
import { Bell, CheckCircle, XCircle, AlertTriangle, Award, BookOpen, RefreshCw, Calendar, Clock, ArrowLeft, ChevronUp } from 'lucide-react';
import { useNotifications } from '@/contexts/NotificationContext';
import { relativeTime } from '@/lib/dateUtils';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import type { Notification, NotificationType } from '@/types/database.types';

type FilterTab = 'all' | 'unread' | 'read';

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'read', label: 'Read' },
];

function typeIcon(type: NotificationType) {
  const base = 'shrink-0';
  switch (type) {
    case 'borrow_approved':
    case 'renewal_approved':
    case 'return_confirmed':
      return <CheckCircle size={18} className={`${base} text-success-500`} />;
    case 'borrow_rejected':
    case 'renewal_rejected':
    case 'reservation_expired':
      return <XCircle size={18} className={`${base} text-danger-500`} />;
    case 'due_reminder_3':
    case 'due_reminder_1':
    case 'due_reminder_0':
    case 'reservation_expiring':
      return <AlertTriangle size={18} className={`${base} text-warning-500`} />;
    case 'overdue':
    case 'overdue_alert':
      return <Clock size={18} className={`${base} text-danger-500`} />;
    case 'badge_earned':
      return <Award size={18} className={`${base} text-amber-500`} />;
    case 'reservation_confirmed':
    case 'reservation_available':
    case 'queue_updated':
      return <BookOpen size={18} className={`${base} text-primary-500`} />;
    case 'new_borrow_request':
    case 'new_renewal_request':
    case 'new_return_request':
      return <RefreshCw size={18} className={`${base} text-primary-500`} />;
    case 'books_due_today':
      return <Calendar size={18} className={`${base} text-warning-500`} />;
    case 'reservation_queue_update':
      return <ArrowLeft size={18} className={`${base} text-primary-500`} />;
    default:
      return <Bell size={18} className={`${base} text-neutral-400`} />;
  }
}

export function NotificationsPageContent() {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead, loadMore, hasMore } =
    useNotifications();
  const [tab, setTab] = useState<FilterTab>('all');
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const handler = () => setShowTop(window.scrollY > 400);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const filtered = notifications.filter(n => {
    if (tab === 'unread') return !n.is_read;
    if (tab === 'read') return n.is_read;
    return true;
  });

  return (
    <div className="page-enter">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100">
            Notifications
          </h1>
          {unreadCount > 0 && (
            <p className="text-body-sm text-neutral-500 dark:text-slate-400 mt-1">
              {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" onClick={markAllAsRead}>
            <CheckCircle size={15} />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-neutral-200 dark:border-slate-700 mb-6">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-5 py-3 text-body-md font-medium relative transition-colors focus:outline-none
              ${tab === t.key
                ? 'text-primary-600 dark:text-primary-400'
                : 'text-neutral-500 dark:text-slate-400 hover:text-neutral-700 dark:hover:text-slate-200'}`}
          >
            {t.label}
            {t.key === 'unread' && unreadCount > 0 && (
              <span className="ml-1.5 text-[10px] font-bold text-white bg-danger-500 rounded-full px-1.5 py-0.5">
                {unreadCount}
              </span>
            )}
            {tab === t.key && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 dark:bg-primary-400" />
            )}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 shadow-sm overflow-hidden">
        {loading && notifications.length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Bell size={48} className="text-neutral-200 dark:text-slate-600 mx-auto mb-4" />
            <p className="font-display font-semibold text-heading-md text-neutral-400 dark:text-slate-500">
              You're all caught up!
            </p>
            <p className="text-body-sm text-neutral-400 dark:text-slate-500 mt-1">
              {tab === 'unread' ? 'No unread notifications.' : 'No notifications yet.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-50 dark:divide-slate-800">
            {filtered.map(n => (
              <NotifRow key={n.id} notif={n} onRead={markAsRead} />
            ))}
          </div>
        )}

        {/* Load more */}
        {hasMore && tab === 'all' && filtered.length > 0 && (
          <div className="p-4 border-t border-neutral-100 dark:border-slate-700 text-center">
            <Button variant="secondary" onClick={loadMore} disabled={loading}>
              {loading ? <><Spinner size="sm" /> Loading…</> : 'Load More'}
            </Button>
          </div>
        )}
      </div>

      {/* Back to top */}
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-8 right-6 z-40 w-11 h-11 rounded-full
                     bg-primary-600 hover:bg-primary-500 text-white shadow-lg
                     flex items-center justify-center
                     transition-all duration-200 animate-fade-slide-up"
        >
          <ChevronUp size={20} />
        </button>
      )}
    </div>
  );
}

// ─── Single row ───────────────────────────────────────────────────────────────

function NotifRow({ notif, onRead }: { notif: Notification; onRead: (id: string) => void }) {
  return (
    <div
      onClick={() => !notif.is_read && onRead(notif.id)}
      className={`flex items-start gap-4 px-5 py-4 transition-colors
        ${!notif.is_read
          ? 'border-l-[3px] border-primary-500 bg-primary-50/30 dark:bg-primary-900/10 cursor-pointer hover:bg-primary-50/60 dark:hover:bg-primary-900/20'
          : 'border-l-[3px] border-transparent hover:bg-neutral-50 dark:hover:bg-slate-800/50'}`}
    >
      <div className="mt-0.5">{typeIcon(notif.type)}</div>
      <div className="flex-1 min-w-0">
        <p className={`text-body-md leading-snug ${!notif.is_read ? 'font-semibold text-neutral-900 dark:text-slate-100' : 'font-medium text-neutral-700 dark:text-slate-200'}`}>
          {notif.title}
        </p>
        <p className="text-body-sm text-neutral-500 dark:text-slate-400 mt-1 leading-relaxed">
          {notif.description}
        </p>
      </div>
      <div className="flex flex-col items-end gap-2 shrink-0">
        <span className="text-caption text-neutral-400 dark:text-slate-500 whitespace-nowrap">
          {relativeTime(notif.created_at)}
        </span>
        {!notif.is_read && (
          <span className="w-2 h-2 rounded-full bg-primary-500" />
        )}
      </div>
    </div>
  );
}
