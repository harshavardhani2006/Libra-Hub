import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Heart,
  Clock,
  Bell,
  Award,
  User,
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Browse Books', to: '/student/browse', icon: BookOpen },
  { label: 'Favorites', to: '/student/favorites', icon: Heart },
  { label: 'History', to: '/student/history', icon: Clock },
  { label: 'Notifications', to: '/student/notifications', icon: Bell },
  { label: 'Badges', to: '/student/badges', icon: Award },
  { label: 'Profile', to: '/student/profile', icon: User },
];

export function StudentSidebar() {
  return (
    <>
      {/* ── Desktop sidebar (≥ 1024px) ─────────────────────────────── */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-white dark:bg-dark-surface border-r border-neutral-100 dark:border-slate-700 min-h-screen pt-6 pb-4">
        {/* Brand */}
        <div className="px-5 mb-8 flex items-center gap-2 font-display font-bold text-lg text-primary-600">
          <BookOpen size={22} />
          LibraHub
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-md text-body-md font-medium transition-colors
                ${isActive
                  ? 'bg-primary-50 dark:bg-slate-700 text-primary-600 dark:text-primary-400'
                  : 'text-neutral-700 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-700/50'}
              `}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* ── Mobile bottom tab bar (< 1024px) ────────────────────────── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-dark-surface border-t border-neutral-100 dark:border-slate-700 flex">
        {NAV_ITEMS.slice(0, 5).map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `
              flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-[10px] font-medium transition-colors
              ${isActive
                ? 'text-primary-600 dark:text-primary-400'
                : 'text-neutral-500 dark:text-slate-400'}
            `}
          >
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
