import { Typography } from '@heroui/react';
import './admin-sidebar.css'
import { NavLink } from "react-router";
import { adminSidebarLinks } from './sidebar';
import { useActiveWorkspace } from '../../../hooks/workspace.hook';
import { canNavigate } from '../../../libs/workspace-access';
const AdminSidebar = () => {
    const workspace = useActiveWorkspace();
    return (
        <aside className="cmp-admin-sidebar">
            <Typography type='body-xs' className="cmp-admin-sidebar-title">My Finance</Typography>
            <nav>
                <ul className="cmp-admin-sidebar-nav">
                    {
                        adminSidebarLinks.filter((link) => canNavigate(workspace, link.to)).map(link => (
                            <li key={link.to}>
                                <NavLink to={link.to} className={({ isActive }) => isActive ? 'active' : ''}>
                                    {
                                        <link.icon size={16} />
                                    }
                                    {link.label}
                                </NavLink>
                            </li>
                        ))
                    }
                </ul>
            </nav>
        </aside>
    );
};

export default AdminSidebar;