import { BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-white dark:bg-dark-surface border-t border-neutral-100 dark:border-slate-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 font-display font-bold text-lg text-primary-600 mb-3">
              <BookOpen size={22} />
              LibraHub
            </div>
            <p className="text-body-sm text-neutral-500 dark:text-slate-400 leading-relaxed">
              A smart digital library management system for educational institutions.
            </p>
          </div>

          {/* Students */}
          <div>
            <h4 className="font-display font-semibold text-neutral-900 dark:text-slate-100 mb-3">
              Students
            </h4>
            <ul className="space-y-2">
              {[
                { label: 'Browse Books', to: '/register' },
                { label: 'Login', to: '/login' },
                { label: 'Register', to: '/register' },
              ].map(item => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-body-sm text-neutral-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Library */}
          <div>
            <h4 className="font-display font-semibold text-neutral-900 dark:text-slate-100 mb-3">
              Library
            </h4>
            <ul className="space-y-2">
              {['About Us', 'Categories', 'New Arrivals', 'Featured Books'].map(item => (
                <li key={item}>
                  <a
                    href="#"
                    className="text-body-sm text-neutral-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-display font-semibold text-neutral-900 dark:text-slate-100 mb-3">
              Support
            </h4>
            <ul className="space-y-2">
              {['FAQ', 'Contact Us', 'Privacy Policy', 'Terms of Service'].map(item => (
                <li key={item}>
                  <a
                    href="#"
                    className="text-body-sm text-neutral-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Copyright bar */}
        <div className="mt-10 pt-6 border-t border-neutral-100 dark:border-slate-700 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-caption text-neutral-500 dark:text-slate-400">
            © {year} LibraHub. All rights reserved.
          </p>
          <p className="text-caption text-neutral-400 dark:text-slate-500">
            Discover. Borrow. Read. Return.
          </p>
        </div>
      </div>
    </footer>
  );
}
