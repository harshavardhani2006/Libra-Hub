import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, BookOpen, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface FormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  form?: string;
}

function validateForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.fullName.trim() || values.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!values.email || !emailRegex.test(values.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
  if (!values.password || !passwordRegex.test(values.password)) {
    errors.password =
      'Password must be at least 8 characters with 1 uppercase letter and 1 number.';
  }

  if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export default function RegisterPage() {
  const navigate = useNavigate();

  const [values, setValues] = useState<FormValues>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setValues(prev => ({ ...prev, [name]: value }));

    // Real-time confirm password check
    if (name === 'confirmPassword' || name === 'password') {
      const updated = { ...values, [name]: value };
      if (updated.confirmPassword && updated.password !== updated.confirmPassword) {
        setErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match.' }));
      } else {
        setErrors(prev => ({ ...prev, confirmPassword: undefined }));
      }
    }
  };

  const handleBlur = (field: keyof FormValues) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const fieldErrors = validateForm(values);
    setErrors(prev => ({ ...prev, [field]: fieldErrors[field] }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const allTouched = { fullName: true, email: true, password: true, confirmPassword: true };
    setTouched(allTouched);

    const validationErrors = validateForm(values);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    setErrors({});

    try {
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: { full_name: values.fullName.trim() },
        },
      });

      // Handle error — including empty {} object from Supabase rate limits
      if (error) {
        const msg = error.message ?? '';
        if (msg.toLowerCase().includes('already registered') || msg.toLowerCase().includes('user already')) {
          setErrors({ email: 'This email is already registered. Try signing in.' });
        } else if (msg.toLowerCase().includes('rate limit') || msg.toLowerCase().includes('email rate')) {
          setErrors({ form: 'Too many sign-up attempts. Please wait a few minutes and try again.' });
        } else if (!msg || msg === '{}') {
          setErrors({ form: 'Sign-up failed. Please disable "Confirm email" in your Supabase Auth settings and try again.' });
        } else {
          setErrors({ form: msg });
        }
        return;
      }

      // Supabase returns identities=[] when email is unconfirmed (duplicate user)
      if (data.user && (!data.user.identities || data.user.identities.length === 0)) {
        setErrors({ email: 'This email is already registered. Try signing in instead.' });
        return;
      }

      // Success — redirect to dashboard
      navigate('/student/dashboard');
    } catch {
      setErrors({ form: 'An unexpected error occurred. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field: keyof FormValues) => `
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
      {/* ── Left brand panel ──────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 to-primary-400 flex-col justify-center px-16 text-white">
        <div className="flex items-center gap-3 mb-8">
          <BookOpen size={40} />
          <span className="font-display font-bold text-3xl">LibraHub</span>
        </div>
        <h2 className="font-display font-bold text-4xl mb-4 leading-tight">
          Start your reading journey today
        </h2>
        <p className="text-white/80 text-lg leading-relaxed">
          Join thousands of students discovering, borrowing, and enjoying books from our
          digital library.
        </p>

        {/* Decorative floating books */}
        <div className="mt-12 grid grid-cols-3 gap-4 opacity-30">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-lg bg-white/20"
              style={{ transform: `rotate(${(i % 3) - 1}deg)` }}
            />
          ))}
        </div>
      </div>

      {/* ── Right form panel ──────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-8 py-12 bg-neutral-50 dark:bg-dark-base">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 font-display font-bold text-xl text-primary-600 mb-8">
            <BookOpen size={26} />
            LibraHub
          </div>

          <div className="bg-white dark:bg-dark-surface rounded-xl shadow-md p-8">
            <h1 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-1">
              Create account
            </h1>
            <p className="text-body-md text-neutral-500 dark:text-slate-400 mb-7">
              Already have one?{' '}
              <Link to="/login" className="text-primary-600 dark:text-primary-400 font-medium hover:underline">
                Sign in
              </Link>
            </p>

            {/* Form-level error */}
            {errors.form && (
              <div className="flex items-center gap-2 p-3 rounded-md bg-danger-100 dark:bg-red-900/20 text-danger-600 text-body-sm mb-5">
                <AlertCircle size={16} />
                {errors.form}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Full Name */}
              <div>
                <label htmlFor="fullName" className="block text-label text-neutral-700 dark:text-slate-300 mb-1.5">
                  Full Name <span className="text-danger-500">*</span>
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Jane Smith"
                  value={values.fullName}
                  onChange={handleChange}
                  onBlur={() => handleBlur('fullName')}
                  aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                  className={inputClass('fullName')}
                />
                {touched.fullName && errors.fullName && (
                  <p id="fullName-error" className="mt-1.5 text-body-sm text-danger-600 flex items-center gap-1">
                    <AlertCircle size={13} />
                    {errors.fullName}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-label text-neutral-700 dark:text-slate-300 mb-1.5">
                  Email Address <span className="text-danger-500">*</span>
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

              {/* Password */}
              <div>
                <label htmlFor="password" className="block text-label text-neutral-700 dark:text-slate-300 mb-1.5">
                  Password <span className="text-danger-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Min 8 chars, 1 uppercase, 1 number"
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

              {/* Confirm Password */}
              <div>
                <label htmlFor="confirmPassword" className="block text-label text-neutral-700 dark:text-slate-300 mb-1.5">
                  Confirm Password <span className="text-danger-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={values.confirmPassword}
                    onChange={handleChange}
                    onBlur={() => handleBlur('confirmPassword')}
                    aria-describedby={errors.confirmPassword ? 'confirm-error' : undefined}
                    className={`${inputClass('confirmPassword')} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(v => !v)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-slate-300"
                  >
                    {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p id="confirm-error" className="mt-1.5 text-body-sm text-danger-600 flex items-center gap-1">
                    <AlertCircle size={13} />
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="
                  w-full h-11 bg-primary-600 hover:bg-primary-500 text-white font-medium rounded-md
                  transition-all duration-150 active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed
                  focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2
                  flex items-center justify-center gap-2 mt-2
                "
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Creating account…
                  </>
                ) : (
                  'Create Account'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
