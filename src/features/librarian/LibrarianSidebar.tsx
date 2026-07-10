import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  BookPlus,
  GitPullRequest,
  CalendarClock,
  RotateCcw,
  Users,
  BarChart2,
  Bell,
  User,
  Menu,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/librarian/dashboard', icon: LayoutDashboard },
  { label: 'Books', to: '/librarian/books', icon: BookOpen },
  { label: 'Add Book', to: '/librarian/books/add', icon: BookPlus },
  { label: 'Borrow Requests', to: '/librarian/borrow-requests', icon: GitPullRequest },
  { label: 'Reservations', to: '/librarian/reservations', icon: CalendarClock },
  { label: 'Returns', to: '/librarian/returns', icon: RotateCcw },
  { label: 'Students', to: '/librarian/students', icon: Users },
  { label: 'Analytics', to: '/librarian/analytics', icon: BarChart2 },
  { label: 'Notifications', to: '/librarian/notifications', icon: Bell },
];

export function LibrarianSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* ── Desktop sidebar ─────────────────────────────────────────── */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-white dark:bg-dark-surface border-r border-neutral-100 dark:border-slate-700 min-h-screen pt-6 pb-4">
        <div className="px-5 mb-8 flex items-center gap-2 font-display font-bold text-lg text-primary-600">
          <BookOpen size={22} />
          LibraHub
          <span className="ml-auto text-[10px] font-label bg-primary-100 dark:bg-slate-700 text-primary-600 dark:text-primary-400 px-1.5 py-0.5 rounded-full">
            Admin
          </span>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/librarian/books'}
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

          {/* Profile at bottom */}
          <NavLink
            to="/librarian/profile"
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-md text-body-md font-medium transition-colors mt-4
              ${isActive
                ? 'bg-primary-50 dark:bg-slate-700 text-primary-600 dark:text-primary-400'
                : 'text-neutral-700 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-700/50'}
            `}
          >
            <User size={18} />
            Profile
          </NavLink>
        </nav>
      </aside>

      {/* ── Mobile hamburger button ──────────────────────────────────── */}
      <div className="lg:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          className="fixed top-4 left-4 z-50 p-2 bg-white dark:bg-dark-surface rounded-md shadow-sm border border-neutral-200 dark:border-slate-700"
        >
          <Menu size={20} className="text-neutral-700 dark:text-slate-300" />
        </button>

        {/* Overlay */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Drawer */}
        <aside
          className={`
            fixed top-0 left-0 z-50 h-full w-64 bg-white dark:bg-dark-surface shadow-xl
            transform transition-transform duration-300
            ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          `}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 dark:border-slate-700">
            <div className="flex items-center gap-2 font-display font-bold text-lg text-primary-600">
              <BookOpen size={20} />
              LibraHub
            </div>
            <button onClick={() => setMobileOpen(false)} aria-label="Close navigation">
              <X size={20} className="text-neutral-500 dark:text-slate-400" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {[...NAV_ITEMS, { label: 'Profile', to: '/librarian/profile', icon: User }].map(
              ({ label, to, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-3 py-2.5 rounded-md text-body-md font-medium transition-colors
                    ${isActive
                      ? 'bg-primary-50 dark:bg-slate-700 text-primary-600'
                      : 'text-neutral-700 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-700/50'}
                  `}
                >
                  <Icon size={18} />
                  {label}
                </NavLink>
              )
            )}
          </nav>
        </aside>
      </div>
    </>
  );
}
