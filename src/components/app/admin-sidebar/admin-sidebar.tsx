import { Button, Typography } from '@heroui/react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import './admin-sidebar.css'
import { NavLink } from "react-router";
import { adminSidebarLinks } from './sidebar';
import { useActiveWorkspace } from '../../../hooks/workspace.hook';
import { canNavigate } from '../../../libs/workspace-access';
const AdminSidebar = ({ isCollapsed, onToggle }: { isCollapsed: boolean; onToggle: () => void }) => {
    const workspace = useActiveWorkspace();
    return (
        <aside className={`cmp-admin-sidebar${isCollapsed ? ' cmp-admin-sidebar--collapsed' : ''}`} aria-label="Finance sidebar">
            <div className="cmp-admin-sidebar-header">
                {!isCollapsed && <Typography type='body-xs' className="cmp-admin-sidebar-title">My Finance</Typography>}
                <Button variant="tertiary" size="lg" isIconOnly className="cmp-admin-sidebar-toggle"
                    aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    aria-expanded={!isCollapsed} aria-controls="finance-sidebar-navigation" onPress={onToggle}>
                    {isCollapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
                </Button>
            </div>
            <nav id="finance-sidebar-navigation" aria-label="Finance navigation">
                <ul className="cmp-admin-sidebar-nav">
                    {
                        adminSidebarLinks.filter((link) => canNavigate(workspace, link.to)).map(link => (
                            <li key={link.to}>
                                <NavLink to={link.to} title={isCollapsed ? link.label : undefined} className={({ isActive }) => isActive ? 'active' : ''}>
                                    {
                                        <link.icon size={16} aria-hidden="true" />
                                    }
                                    <span className={isCollapsed ? 'sr-only' : undefined}>{link.label}</span>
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