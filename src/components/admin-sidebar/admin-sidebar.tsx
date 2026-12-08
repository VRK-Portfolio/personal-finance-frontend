const AdminSidebar = () => {
    return (
        <aside className="cmp-admin-sidebar">
            <nav>
                <ul>
                    <li>
                        <a href="/app/dashboard">Dashboard</a>
                    </li>
                    <li>
                        <a href="/app/profile">Profile</a>
                    </li>
                </ul>
            </nav>
        </aside>
    );
};

export default AdminSidebar;