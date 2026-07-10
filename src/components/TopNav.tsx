import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, User, BookOpen } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NotificationBell } from '@/components/NotificationBell';

interface TopNavProps {
  portalType: 'student' | 'librarian';
}

export function TopNav({ portalType }: TopNavProps) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setDropdownOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const profilePath =
    portalType === 'student' ? '/student/profile' : '/librarian/profile';

  const handleSignOut = async () => {
    setDropdownOpen(false);
    await signOut();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-white dark:bg-dark-surface border-b border-neutral-100 dark:border-slate-700 flex items-center px-4 lg:px-6 gap-4">
      {/* Logo */}
      <Link
        to={portalType === 'student' ? '/student/dashboard' : '/librarian/dashboard'}
        className="flex items-center gap-2 font-display font-bold text-lg text-primary-600 mr-auto"
      >
        <BookOpen size={22} />
        LibraHub
      </Link>

      {/* Notification bell */}
      <NotificationBell />

      <ThemeToggle />

      {/* Avatar dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setDropdownOpen(v => !v)}
          className="flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-neutral-100 dark:hover:bg-slate-700 transition-colors"
          aria-label="Account menu"
          aria-haspopup="true"
          aria-expanded={dropdownOpen}
        >
          {/* Avatar circle */}
          <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-slate-600 flex items-center justify-center text-primary-600 dark:text-primary-400 font-semibold text-sm">
            {profile?.full_name?.charAt(0).toUpperCase() ?? '?'}
          </div>
          <span className="hidden sm:block text-body-md text-neutral-700 dark:text-slate-200 max-w-[120px] truncate">
            {profile?.full_name ?? 'User'}
          </span>
          <ChevronDown size={16} className="text-neutral-400 dark:text-slate-500" />
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-elevated rounded-lg shadow-md border border-neutral-100 dark:border-slate-700 py-1 z-50 animate-fade-slide-up">
            <Link
              to={profilePath}
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 text-body-md text-neutral-700 dark:text-slate-200 hover:bg-neutral-50 dark:hover:bg-slate-700 transition-colors"
            >
              <User size={16} />
              Profile
            </Link>
            <hr className="my-1 border-neutral-100 dark:border-slate-700" />
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-body-md text-danger-500 hover:bg-danger-100 dark:hover:bg-red-900/20 transition-colors"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
