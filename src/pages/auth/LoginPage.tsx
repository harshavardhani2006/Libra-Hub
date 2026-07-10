import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, BookOpen, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface FormValues {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface FormErrors {
  email?: string;
  password?: string;
  form?: string;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [values, setValues] = useState<FormValues>({ email: '', password: '', rememberMe: false });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setValues(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleBlur = (field: 'email' | 'password') => {
    setTouched(prev => ({ ...prev, [field]: true }));
    if (field === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!values.email || !emailRegex.test(values.email)) {
        setErrors(prev => ({ ...prev, email: 'Please enter a valid email address.' }));
      } else {
        setErrors(prev => ({ ...prev, email: undefined }));
      }
    }
    if (field === 'password' && !values.password) {
      setErrors(prev => ({ ...prev, password: 'Password is required.' }));
    } else {
      setErrors(prev => ({ ...prev, password: undefined }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const newErrors: FormErrors = {};
    if (!values.email || !emailRegex.test(values.email)) newErrors.email = 'Please enter a valid email address.';
    if (!values.password) newErrors.password = 'Password is required.';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    setErrors({});

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        const msg = error.message ?? '';
        if (!msg || msg === '{}') {
          setErrors({ form: 'Sign-in failed. Your email may not be confirmed yet. Go to Supabase Dashboard → Authentication → Providers → Email and turn off "Confirm email", then try again.' });
        } else {
          setErrors({ form: 'Invalid email or password.' });
        }
        return;
      }

      if (data.user) {
        // Fetch role to determine redirect
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();

        if (profileData?.role === 'librarian') {
          navigate('/librarian/dashboard');
        } else {
          navigate('/student/dashboard');
        }
      }
    } catch {
      setErrors({ form: 'An unexpected error occurred. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setOauthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setErrors({ form: error.message });
        setOauthLoading(false);
      }
      // On success the browser will redirect — no need to setOauthLoading(false)
    } catch {
      setErrors({ form: 'Google sign-in failed. Please try again.' });
      setOauthLoading(false);
    }
  };

  const inputClass = (field: 'email' | 'password') => `
    w-full h-11 px-4 rounded-md border-[1.5px] bg-white dark:bg-slate-800 text-neutral-900 dark:text-slate-100
    placeholder:text-neutral-400 dark:placeholder:text-slate-500
    focus:outline-none focus:ring-[3px] focus:ring-primary-100 dark:focus:ring-primary-400/20
    transition-colors duration-150
    ${touched[field] && errors[field]
      ? 'border-danger-500 focus:border-danger-500'
      : 'border-neutral-300 dark:border-slate-600 focus:border-primary-500 dark:focus:border-primary-400'}
  `;

  return (
    <div className="min-h-screen flex">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 to-primary-400 flex-col justify-center px-16 text-white">
        <div className="flex items-center gap-3 mb-8">
          <BookOpen size={40} />
          <span className="font-display font-bold text-3xl">LibraHub</span>
        </div>
        <h2 className="font-display font-bold text-4xl mb-4 leading-tight">
          Welcome back, reader
        </h2>
        <p className="text-white/80 text-lg leading-relaxed">
          Sign in to access your borrowed books, reservations, and reading history.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-8 py-12 bg-neutral-50 dark:bg-dark-base">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 font-display font-bold text-xl text-primary-600 mb-8">
            <BookOpen size={26} />
            LibraHub
          </div>

          <div className="bg-white dark:bg-dark-surface rounded-xl shadow-md p-8">
            <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-1">
              Sign in
            </h1>
            <p className="text-body-md text-neutral-500 dark:text-slate-400 mb-7">
              New to LibraHub?{' '}
              <Link to="/register" className="text-primary-600 dark:text-primary-400 font-medium hover:underline">
                Create an account
              </Link>
            </p>

            {/* Google OAuth */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={oauthLoading}
              className="
                w-full h-11 border border-neutral-300 dark:border-slate-600 rounded-md
                flex items-center justify-center gap-3
                text-body-md text-neutral-700 dark:text-slate-200 font-medium
                hover:bg-neutral-50 dark:hover:bg-slate-700 transition-colors
                disabled:opacity-60 disabled:cursor-not-allowed
                mb-5
              "
            >
              {oauthLoading ? (
                <div className="w-4 h-4 border-2 border-neutral-400 border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                  <path fill="#4285F4" d="M16.51 8H8.98v3h4.3c-.18 1-.74 1.48-1.6 2.04v2.01h2.6a7.8 7.8 0 0 0 2.38-5.88c0-.57-.05-.66-.15-1.18z"/>
                  <path fill="#34A853" d="M8.98 17c2.16 0 3.97-.72 5.3-1.94l-2.6-2a4.8 4.8 0 0 1-7.18-2.54H1.83v2.07A8 8 0 0 0 8.98 17z"/>
                  <path fill="#FBBC05" d="M4.5 10.52a4.8 4.8 0 0 1 0-3.04V5.41H1.83a8 8 0 0 0 0 7.18l2.67-2.07z"/>
                  <path fill="#EA4335" d="M8.98 4.18c1.17 0 2.23.4 3.06 1.2l2.3-2.3A8 8 0 0 0 1.83 5.4L4.5 7.49a4.77 4.77 0 0 1 4.48-3.3z"/>
                </svg>
              )}
              Continue with Google
            </button>

            <div className="relative flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-neutral-200 dark:bg-slate-700" />
              <span className="text-label text-neutral-400 dark:text-slate-500">or</span>
              <div className="flex-1 h-px bg-neutral-200 dark:bg-slate-700" />
            </div>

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
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="jane@university.edu"
                  value={values.email}
                  onChange={handleChange}
                  onBlur={() => handleBlur('email')}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className={inputClass('email')}
                />
                {touched.email && errors.email && (
                  <p id="email-error" className="mt-1.5 text-body-sm text-danger-600 flex items-center gap-1">
                    <AlertCircle size={13} />
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label htmlFor="password" className="text-label text-neutral-700 dark:text-slate-300">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-label text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Your password"
                    value={values.password}
                    onChange={handleChange}
                    onBlur={() => handleBlur('password')}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                    className={`${inputClass('password')} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {touched.password && errors.password && (
                  <p id="password-error" className="mt-1.5 text-body-sm text-danger-600 flex items-center gap-1">
                    <AlertCircle size={13} />
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Remember me */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={values.rememberMe}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-neutral-300 dark:border-slate-600 text-primary-600 focus:ring-primary-400"
                />
                <span className="text-body-sm text-neutral-600 dark:text-slate-400">Remember me</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="
                  w-full h-11 bg-primary-600 hover:bg-primary-500 text-white font-medium rounded-md
                  transition-all duration-150 active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed
                  focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2
                  flex items-center justify-center gap-2 mt-1
                "
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Signing in…
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
