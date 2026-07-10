import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      setError('Password must be at least 8 characters with 1 uppercase letter and 1 number.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase = `
    w-full h-11 px-4 rounded-md border-[1.5px] border-neutral-300 dark:border-slate-600
    bg-white dark:bg-slate-800 text-neutral-900 dark:text-slate-100
    placeholder:text-neutral-400 focus:outline-none
    focus:border-primary-500 focus:ring-[3px] focus:ring-primary-100 dark:focus:ring-primary-400/20
    transition-colors
  `;

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-dark-base px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-100 dark:bg-slate-700 rounded-xl mb-4">
            <KeyRound size={28} className="text-primary-600 dark:text-primary-400" />
          </div>
          <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-2">
            Reset your password
          </h1>
          <p className="text-body-md text-neutral-500 dark:text-slate-400">
            Choose a new secure password.
          </p>
        </div>

        <div className="bg-white dark:bg-dark-surface rounded-xl shadow-md p-8">
          {success ? (
            <div className="text-center py-4">
              <CheckCircle size={48} className="text-success-500 mx-auto mb-4" />
              <h2 className="font-display font-semibold text-heading-md text-neutral-900 dark:text-slate-100 mb-2">
                Password updated!
              </h2>
              <p className="text-body-md text-neutral-500 dark:text-slate-400">
                Redirecting you to login…
              </p>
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
                  <label htmlFor="password" className="block text-label text-neutral-700 dark:text-slate-300 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Min 8 chars, 1 uppercase, 1 number"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className={`${inputBase} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(v => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-label text-neutral-700 dark:text-slate-300 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      className={`${inputBase} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(v => !v)}
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                    >
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="
                    w-full h-11 bg-primary-600 hover:bg-primary-500 text-white font-medium rounded-md
                    transition-all active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed
                    flex items-center justify-center gap-2 mt-2
                  "
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Updating password…
                    </>
                  ) : (
                    'Update Password'
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
