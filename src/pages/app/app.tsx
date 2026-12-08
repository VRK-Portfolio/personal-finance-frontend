import { Outlet } from 'react-router';
import { AdminHeader } from '../../components/admin-header/admin-header';
import AdminSidebar from '../../components/admin-sidebar/admin-sidebar';
import './app.css'

export function ProtectedLayout() {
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