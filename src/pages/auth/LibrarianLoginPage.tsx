import { useState, type FormEvent, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Shield, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface FormErrors {
  email?: string;
  password?: string;
  form?: string;
}

export default function LibrarianLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });

    const newErrors: FormErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) newErrors.email = 'Please enter a valid email address.';
    if (!password) newErrors.password = 'Password is required.';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    setErrors({});

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        setErrors({ form: 'Invalid email or password.' });
        return;
      }

      if (data.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();

        if (profileData?.role !== 'librarian') {
          await supabase.auth.signOut();
          setErrors({ form: 'Access denied. Use the student login.' });
          return;
        }

        navigate('/librarian/dashboard');
      }
    } catch {
      setErrors({ form: 'An unexpected error occurred. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const emailError = touched.email && errors.email;
  const passwordError = touched.password && errors.password;

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-dark-base px-4 py-12">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-100 dark:bg-slate-700 rounded-xl mb-4">
            <Shield size={28} className="text-primary-600 dark:text-primary-400" />
          </div>
          <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-2">
            Librarian Portal
          </h1>
          <p className="text-body-md text-neutral-500 dark:text-slate-400">
            Authorized personnel only.
          </p>
        </div>

        <div className="bg-white dark:bg-dark-surface rounded-xl shadow-md p-8">
          {errors.form && (
            <div className="flex items-center gap-2 p-3 rounded-md bg-danger-100 dark:bg-red-900/20 text-danger-600 text-body-sm mb-5">
              <AlertCircle size={16} />
              {errors.form}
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
                placeholder="librarian@institution.edu"
                value={email}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                onBlur={() => setTouched(p => ({ ...p, email: true }))}
                aria-describedby={emailError ? 'email-error' : undefined}
                className={`
                  w-full h-11 px-4 rounded-md border-[1.5px] bg-white dark:bg-slate-800
                  text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400
                  focus:outline-none focus:ring-[3px] focus:ring-primary-100 dark:focus:ring-primary-400/20
                  transition-colors
                  ${emailError
                    ? 'border-danger-500 focus:border-danger-500'
                    : 'border-neutral-300 dark:border-slate-600 focus:border-primary-500'}
                `}
              />
              {emailError && (
                <p id="email-error" className="mt-1.5 text-body-sm text-danger-600 flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-label text-neutral-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                  onBlur={() => setTouched(p => ({ ...p, password: true }))}
                  aria-describedby={passwordError ? 'password-error' : undefined}
                  className={`
                    w-full h-11 px-4 pr-11 rounded-md border-[1.5px] bg-white dark:bg-slate-800
                    text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400
                    focus:outline-none focus:ring-[3px] focus:ring-primary-100 dark:focus:ring-primary-400/20
                    transition-colors
                    ${passwordError
                      ? 'border-danger-500 focus:border-danger-500'
                      : 'border-neutral-300 dark:border-slate-600 focus:border-primary-500'}
                  `}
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
              {passwordError && (
                <p id="password-error" className="mt-1.5 text-body-sm text-danger-600 flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.password}
                </p>
              )}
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
                  Signing in…
                </>
              ) : (
                'Sign In to Librarian Portal'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
