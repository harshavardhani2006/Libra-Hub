import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/components/ui/Toast';
import { NotificationProvider } from '@/contexts/NotificationContext';
import App from './App.tsx';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,          // 1 min — sensible default for most queries
      gcTime: 300_000,            // 5 min — keep unused cache before garbage-collecting
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// ── Per-query stale-time overrides ────────────────────────────────────────
// These are applied at the query level via queryFn options in each hook/page.
// The constants are exported here so every callsite can import them instead
// of hard-coding magic numbers.
//
//   books catalog     → 300_000  (5 min)  — content changes rarely
//   notifications     → 0        (always) — must be real-time
//   analytics charts  → 120_000  (2 min)  — dashboards refresh periodically
//   user profile      → 600_000  (10 min) — changes only on edit
//
export const STALE = {
  booksCatalog:   300_000,
  notifications:  0,
  analytics:      120_000,
  userProfile:    600_000,
} as const;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <NotificationProvider>
              <App />
            </NotificationProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
      {/* Devtools only rendered in development */}
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  </StrictMode>
);
