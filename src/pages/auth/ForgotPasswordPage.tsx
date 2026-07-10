import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (resetError) {
        setError('Something went wrong. Please try again.');
        return;
      }

      // Always show generic success — never confirm whether email exists
      setSubmitted(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-dark-base px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-100 dark:bg-slate-700 rounded-xl mb-4">
            <Mail size={28} className="text-primary-600 dark:text-primary-400" />
          </div>
          <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-2">
            Forgot password?
          </h1>
          <p className="text-body-md text-neutral-500 dark:text-slate-400">
            Enter your email and we'll send you a reset link.
          </p>
        </div>

        <div className="bg-white dark:bg-dark-surface rounded-xl shadow-md p-8">
          {submitted ? (
            <div className="text-center py-4">
              <CheckCircle size={48} className="text-success-500 mx-auto mb-4" />
              <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100 mb-2">
                Check your inbox
              </h2>
              <p className="text-body-md text-neutral-500 dark:text-slate-400 mb-6">
                If this email is registered, a reset link has been sent.
              </p>
              <Link
                to="/login"
                className="flex items-center justify-center gap-2 text-primary-600 dark:text-primary-400 font-medium hover:underline"
              >
                <ArrowLeft size={16} />
                Back to login
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-md bg-danger-100 dark:bg-red-900/20 text-danger-600 text-body-sm mb-5">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div>
                  <label htmlFor="email" className="block text-label text-neutral-700 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="jane@university.edu"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="
                      w-full h-11 px-4 rounded-md border-[1.5px] border-neutral-300 dark:border-slate-600
                      bg-white dark:bg-slate-800 text-neutral-900 dark:text-slate-100
                      placeholder:text-neutral-400 focus:outline-none
                      focus:border-primary-500 focus:ring-[3px] focus:ring-primary-100
                      dark:focus:ring-primary-400/20 transition-colors
                    "
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="
                    w-full h-11 bg-primary-600 hover:bg-primary-500 text-white font-medium rounded-md
                    transition-all active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed
                    flex items-center justify-center gap-2
                  "
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Sending…
                    </>
                  ) : (
                    'Send Reset Link'
                  )}
                </button>

                <Link
                  to="/login"
                  className="flex items-center justify-center gap-2 text-body-sm text-neutral-500 dark:text-slate-400 hover:text-primary-600 transition-colors"
                >
                  <ArrowLeft size={15} />
                  Back to login
                </Link>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
