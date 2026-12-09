import { Outlet } from 'react-router';
import { AdminHeader } from '../../components/admin-header/admin-header';
import AdminSidebar from '../../components/admin-sidebar/admin-sidebar';
import './app.css'
import { useWorkspace } from '../../hooks/workspace.hook';
import { CreateWorkspace } from '../../components/create-workspace/create-workspace';
import { Card, Spinner } from '@heroui/react';

export function ProtectedLayout() {
  const { workspaceData, workspaceIsLoading, workspaceError } = useWorkspace();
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
            <div className="grid grid-cols-1 lg:grid-cols-3 w-full">
              <Card className="col-start-2 w-full h-fit">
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
          <main className="pg-app-main">
            <Outlet />
          </main>
        </div>
      </div>
  );
}