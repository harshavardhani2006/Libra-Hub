import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Menu, X } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Browse', href: '#browse' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav
      className={`
        fixed top-0 left-0 right-0 z-50 transition-all duration-300
        ${scrolled
          ? 'bg-white/90 dark:bg-dark-surface/90 backdrop-blur-md shadow-sm'
          : 'bg-transparent'}
      `}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 font-display font-bold text-xl text-primary-600">
            <BookOpen size={28} className="text-primary-600" />
            LibraHub
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map(link => (
              <a
                key={link.label}
                href={link.href}
                className="text-body-md text-neutral-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            <button
              onClick={() => navigate('/login')}
              className="px-4 py-2 text-primary-600 border border-primary-600 rounded-md text-body-md font-medium hover:bg-primary-50 dark:hover:bg-slate-800 transition-colors"
            >
              Login
            </button>
            <button
              onClick={() => navigate('/register')}
              className="px-4 py-2 bg-primary-600 text-white rounded-md text-body-md font-medium hover:bg-primary-500 transition-colors shadow-sm"
            >
              Register
            </button>
          </div>

          {/* Mobile hamburger */}
          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setMobileOpen(v => !v)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              className="p-2 rounded-md text-neutral-700 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-700"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div id="mobile-nav" className="md:hidden bg-white dark:bg-dark-surface border-t border-neutral-100 dark:border-slate-700 px-4 py-4 flex flex-col gap-4">
          {NAV_LINKS.map(link => (
            <a
              key={link.label}
              href={link.href}
              className="text-body-md text-neutral-700 dark:text-slate-300 hover:text-primary-600"
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <div className="flex flex-col gap-2 pt-2 border-t border-neutral-100 dark:border-slate-700">
            <button
              onClick={() => { navigate('/login'); setMobileOpen(false); }}
              className="w-full px-4 py-2.5 border border-primary-600 text-primary-600 rounded-md font-medium"
            >
              Login
            </button>
            <button
              onClick={() => { navigate('/register'); setMobileOpen(false); }}
              className="w-full px-4 py-2.5 bg-primary-600 text-white rounded-md font-medium"
            >
              Register
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
