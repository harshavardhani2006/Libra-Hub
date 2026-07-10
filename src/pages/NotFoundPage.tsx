import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 dark:bg-dark-base px-4 page-enter">
      <BookOpen size={80} className="text-primary-400 mb-6" />
      <h1 className="text-heading-xl font-display text-neutral-900 dark:text-slate-100 mb-3">
        Page Not Found
      </h1>
      <p className="text-body-lg text-neutral-500 dark:text-slate-400 mb-8 text-center max-w-md">
        The page you are looking for doesn't exist or has been moved.
      </p>
      <div className="flex gap-4">
        <button
          onClick={() => window.history.back()}
          className="px-5 py-2.5 rounded-md border border-primary-600 text-primary-600 font-medium hover:bg-primary-50 dark:hover:bg-slate-800 transition-colors"
        >
          Go Back
        </button>
        <Link
          to="/"
          className="px-5 py-2.5 rounded-md bg-primary-600 text-white font-medium hover:bg-primary-500 transition-colors"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}
