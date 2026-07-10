import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { supabase } from '@/lib/supabase';

/**
 * Handles the OAuth redirect from Google (and the magic-link / password-reset
 * flows). Supabase automatically exchanges the code in the URL hash/query for
 * a session; we just wait for onAuthStateChange to fire and then redirect.
 */
export default function AuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    // exchangeCodeForSession handles PKCE code in ?code= param
    const url = new URL(window.location.href);
    const code = url.searchParams.get('code');

    if (code) {
      supabase.auth
        .exchangeCodeForSession(code)
        .then(async ({ data, error }) => {
          if (error || !data.session) {
            navigate('/login', { replace: true });
            return;
          }

          // Determine role and redirect
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', data.session.user.id)
            .single();

          if (profile?.role === 'librarian') {
            navigate('/librarian/dashboard', { replace: true });
          } else {
            navigate('/student/dashboard', { replace: true });
          }
        })
        .catch(() => navigate('/login', { replace: true }));
    } else {
      // Fallback — listen for onAuthStateChange to pick up hash-based session
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_IN' && session) {
          subscription.unsubscribe();

          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', session.user.id)
            .single();

          if (profile?.role === 'librarian') {
            navigate('/librarian/dashboard', { replace: true });
          } else {
            navigate('/student/dashboard', { replace: true });
          }
        }

        if (event === 'PASSWORD_RECOVERY') {
          subscription.unsubscribe();
          navigate('/reset-password', { replace: true });
        }
      });

      // Safety timeout — if nothing fires in 5s, go home
      const timeout = setTimeout(() => {
        subscription.unsubscribe();
        navigate('/', { replace: true });
      }, 5000);

      return () => {
        clearTimeout(timeout);
        subscription.unsubscribe();
      };
    }
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 dark:bg-dark-base gap-5">
      <div className="flex items-center gap-2 font-display font-bold text-2xl text-primary-600">
        <BookOpen size={32} />
        LibraHub
      </div>
      <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      <p className="text-body-md text-neutral-500 dark:text-slate-400">Signing you in…</p>
    </div>
  );
}
