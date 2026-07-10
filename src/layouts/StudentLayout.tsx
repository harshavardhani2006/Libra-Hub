import { Outlet } from 'react-router-dom';
import { StudentSidebar } from '@/features/student/StudentSidebar';
import { TopNav } from '@/components/TopNav';

export function StudentLayout() {
  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-dark-base flex">
      <StudentSidebar />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopNav portalType="student" />

        {/* Page content — add bottom padding on mobile for the tab bar */}
        <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-6 page-enter">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
