import { useNavigate } from 'react-router-dom';
import {
  CheckCircle, XCircle, AlertTriangle, Bell, Award,
  Calendar, RefreshCw, ArrowLeft, BookOpen, Clock,
} from 'lucide-react';
import { useNotifications } from '@/contexts/NotificationContext';
import { useAuth } from '@/contexts/AuthContext';
import { relativeTime } from '@/lib/dateUtils';
import { Spinner } from '@/components/ui/Spinner';
import type { Notification, NotificationType } from '@/types/database.types';

interface NotificationPanelProps {
  onClose: () => void;
}

// ─── Per-type icon + colour ────────────────────────────────────────────────

function typeIcon(type: NotificationType) {
  const base = 'shrink-0 mt-0.5';
  switch (type) {
    case 'borrow_approved':
    case 'renewal_approved':
    case 'return_confirmed':
      return <CheckCircle size={16} className={`${base} text-success-500`} />;
    case 'borrow_rejected':
    case 'renewal_rejected':
    case 'reservation_expired':
      return <XCircle size={16} className={`${base} text-danger-500`} />;
    case 'due_reminder_3':
    case 'due_reminder_1':
    case 'due_reminder_0':
    case 'reservation_expiring':
      return <AlertTriangle size={16} className={`${base} text-warning-500`} />;
    case 'overdue':
      return <Clock size={16} className={`${base} text-danger-500`} />;
    case 'badge_earned':
      return <Award size={16} className={`${base} text-amber-500`} />;
    case 'reservation_confirmed':
    case 'reservation_available':
    case 'queue_updated':
      return <BookOpen size={16} className={`${base} text-primary-500`} />;
    case 'new_borrow_request':
    case 'new_renewal_request':
    case 'new_return_request':
      return <RefreshCw size={16} className={`${base} text-primary-500`} />;
    case 'books_due_today':
    case 'overdue_alert':
      return <Calendar size={16} className={`${base} text-warning-500`} />;
    case 'reservation_queue_update':
      return <ArrowLeft size={16} className={`${base} text-primary-500`} />;
    default:
      return <Bell size={16} className={`${base} text-neutral-400`} />;
  }
}

// ─── Single notification row ───────────────────────────────────────────────

function NotifItem({
  notif,
  onClick,
}: {
  notif: Notification;
  onClick: (n: Notification) => void;
}) {
  return (
    <button
      onClick={() => onClick(notif)}
      className={`w-full text-left flex items-start gap-3 px-4 py-3 transition-colors hover:bg-neutral-50 dark:hover:bg-slate-700/50
        ${!notif.is_read
          ? 'border-l-[3px] border-primary-500 bg-primary-50/40 dark:bg-primary-900/10'
          : 'border-l-[3px] border-transparent'}
      `}
    >
      {typeIcon(notif.type)}
      <div className="flex-1 min-w-0">
        <p className={`text-body-sm leading-snug ${!notif.is_read ? 'font-semibold text-neutral-900 dark:text-slate-100' : 'font-medium text-neutral-700 dark:text-slate-200'}`}>
          {notif.title}
        </p>
        <p className="text-caption text-neutral-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
          {notif.description}
        </p>
      </div>
      <span className="text-[10px] text-neutral-400 dark:text-slate-500 whitespace-nowrap shrink-0 mt-0.5">
        {relativeTime(notif.created_at)}
      </span>
    </button>
  );
}

// ─── Panel ────────────────────────────────────────────────────────────────────

export function NotificationPanel({ onClose }: NotificationPanelProps) {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const { profile } = useAuth();
  const navigate = useNavigate();

  const recent = notifications.slice(0, 5);
  const notifPath = profile?.role === 'librarian' ? '/librarian/notifications' : '/student/notifications';

  const handleClick = async (n: Notification) => {
    await markAsRead(n.id);
    onClose();
  };

  const handleMarkAll = async () => {
    await markAllAsRead();
  };

  const handleViewAll = () => {
    navigate(notifPath);
    onClose();
  };

  return (
    <div className="absolute right-0 top-[calc(100%+8px)] w-[360px] bg-white dark:bg-dark-elevated rounded-xl shadow-xl border border-neutral-100 dark:border-slate-700 z-50 animate-fade-slide-up overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <span className="font-display font-semibold text-body-md text-neutral-900 dark:text-slate-100">
            Notifications
          </span>
          {unreadCount > 0 && (
            <span className="text-[10px] font-bold text-white bg-danger-500 rounded-full px-1.5 py-0.5">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAll}
            className="text-caption text-primary-600 dark:text-primary-400 hover:underline"
          >
            Mark all read
          </button>
        )}
      </div>

      {/* Body */}
      <div className="divide-y divide-neutral-50 dark:divide-slate-800">
        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Spinner size="md" />
          </div>
        ) : recent.length === 0 ? (
          <div className="text-center py-10 px-4">
            <Bell size={32} className="text-neutral-200 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-body-sm text-neutral-400 dark:text-slate-500">
              You're all caught up!
            </p>
          </div>
        ) : (
          recent.map(n => (
            <NotifItem key={n.id} notif={n} onClick={handleClick} />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-neutral-100 dark:border-slate-700">
        <button
          onClick={handleViewAll}
          className="w-full px-4 py-3 text-body-sm text-primary-600 dark:text-primary-400 font-medium hover:bg-neutral-50 dark:hover:bg-slate-700/50 transition-colors"
        >
          View All Notifications →
        </button>
      </div>
    </div>
  );
}
