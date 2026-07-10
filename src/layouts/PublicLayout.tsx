import type { ReactNode } from 'react';
import { Navbar } from '@/features/public/Navbar';
import { Footer } from '@/features/public/Footer';

interface PublicLayoutProps {
  children: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 dark:bg-dark-base">
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
