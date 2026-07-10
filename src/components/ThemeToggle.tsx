import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="relative w-9 h-9 flex items-center justify-center rounded-md
                 hover:bg-neutral-100 dark:hover:bg-slate-700
                 transition-colors duration-150
                 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
    >
      {/* Sun — visible in dark mode (click to go light) */}
      <Sun
        size={18}
        className={`absolute text-amber-400 transition-all duration-200
          ${isDark ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 rotate-90 scale-75'}`}
      />
      {/* Moon — visible in light mode (click to go dark) */}
      <Moon
        size={18}
        className={`absolute text-indigo-500 dark:text-indigo-400 transition-all duration-200
          ${isDark ? 'opacity-0 -rotate-90 scale-75' : 'opacity-100 rotate-0 scale-100'}`}
      />
    </button>
  );
}
