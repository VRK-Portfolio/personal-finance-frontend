import { Outlet, useLocation } from 'react-router';
import { useState } from 'react';
import { AdminHeader } from '../../components/app/admin-header/admin-header';
import AdminSidebar from '../../components/app/admin-sidebar/admin-sidebar';
import './app.css'
import { useWorkspace } from '../../hooks/workspace.hook';
import { CreateWorkspace } from '../../components/create-workspace/create-workspace';
import { Card } from '@heroui/react';
import { MobileNav } from '../../components/app/mobile-nav/mobile-nav';
import { AppRouteSkeleton, AppSidebarSkeleton } from '../../components/app/app-loading/app-loading';

export function ProtectedLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const toggleSidebar = () => setIsSidebarCollapsed(collapsed => !collapsed);
  const contentClassName = `pg-app-content${isSidebarCollapsed ? ' pg-app-content--sidebar-collapsed' : ''}`;
  const { pathname } = useLocation();
  const { workspaceData, workspaceIsLoading, workspaceError } = useWorkspace();
  if (pathname === '/app/profile' || pathname === '/app/salary') {
    return (
      <div className="pg-app">
        <AdminHeader />
        <div className={contentClassName}>
          {!!workspaceData?.length && <div className="pg-app-sidebar"><AdminSidebar isCollapsed={isSidebarCollapsed} onToggle={toggleSidebar} /></div>}
          <main className={`pg-app-main ${workspaceData?.length ? 'pg-app-main--with-mobile-nav' : ''}`}><Outlet /></main>
        </div>
        {!!workspaceData?.length && <MobileNav />}
      </div>
    );
  }
  if (workspaceIsLoading || workspaceError) {
    return (
      <div className="pg-app">
        <AdminHeader />
        <div className={contentClassName}>
          {!workspaceError && <AppSidebarSkeleton />}
          <main className={`pg-app-main${workspaceError ? ' flex items-center justify-center' : ''}`}>
            {workspaceError ? (
              <p role="alert" className="text-danger">{workspaceError.message}</p>
            ) : (
              <AppRouteSkeleton />
            )}
          </main>
        </div>
      </div>
    );
  }
  if(!workspaceData?.length) {
    return (
      <div className="pg-app">
        <AdminHeader />
        <div className={contentClassName}>
          <main className="pg-app-main flex items-center">
            <div className="mx-auto w-full max-w-xl">
              <Card className="w-full">
                <Card.Content>
                  <CreateWorkspace />
                </Card.Content>
              </Card>
            </div>
          </main>
        </div>
      </div>
    )
  }
  return (
      <div className="pg-app">
        <AdminHeader />
        <div className={contentClassName}>
          <div className="pg-app-sidebar">
            <AdminSidebar isCollapsed={isSidebarCollapsed} onToggle={toggleSidebar} />
          </div>
          <main className="pg-app-main pg-app-main--with-mobile-nav">
            <Outlet />
          </main>
        </div>
        <MobileNav />
      </div>
  );
}