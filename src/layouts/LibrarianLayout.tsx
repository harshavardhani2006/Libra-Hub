import { Outlet } from 'react-router-dom';
import { LibrarianSidebar } from '@/features/librarian/LibrarianSidebar';
import { TopNav } from '@/components/TopNav';

export function LibrarianLayout() {
  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-dark-base flex">
      <LibrarianSidebar />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopNav portalType="librarian" />

        <main className="flex-1 p-4 lg:p-6 page-enter">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
