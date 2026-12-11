import { Outlet, useLocation } from 'react-router';
import { AdminHeader } from '../../components/app/admin-header/admin-header';
import AdminSidebar from '../../components/app/admin-sidebar/admin-sidebar';
import './app.css'
import { useWorkspace } from '../../hooks/workspace.hook';
import { CreateWorkspace } from '../../components/create-workspace/create-workspace';
import { Card, Spinner } from '@heroui/react';
import { MobileNav } from '../../components/app/mobile-nav/mobile-nav';

export function ProtectedLayout() {
  const { pathname } = useLocation();
  const { workspaceData, workspaceIsLoading, workspaceError } = useWorkspace();
  if (pathname === '/app/profile') {
    return (
      <div className="pg-app">
        <AdminHeader />
        <div className="pg-app-content">
          {!!workspaceData?.length && <div className="pg-app-sidebar"><AdminSidebar /></div>}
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
        <div className="pg-app-content">
          <main className="pg-app-main flex items-center justify-center">
            {workspaceError ? (
              <p role="alert" className="text-danger">{workspaceError.message}</p>
            ) : (
              <Spinner aria-label="Loading workspaces" />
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
        <div className="pg-app-content">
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
        <div className="pg-app-content">
          <div className="pg-app-sidebar">
            <AdminSidebar />
          </div>
          <main className="pg-app-main pg-app-main--with-mobile-nav">
            <Outlet />
          </main>
        </div>
        <MobileNav />
      </div>
  );
}