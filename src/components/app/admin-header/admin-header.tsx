import { Link, useNavigate } from "react-router"
import './admin-header.css'
import { Avatar, Button, Dropdown, toast } from "@heroui/react"
import { useLogout } from "../../../hooks/login.hook"
import { Calculator, CircleExclamationPoint, LogOut, Moon, UserCog, Sun, ChevronDown, Building2 } from "lucide-react"
import { useEffect, useState } from "react"
import { useProfile } from "../../../hooks/profile.hook"
import { useGetSelectedWorkspace, useWorkspace } from "../../../hooks/workspace.hook"
import { Shimmer } from "../app-loading/app-loading"
export const AdminHeader = () => {
    const { onLogout, isPending, error } = useLogout();
    const { setSelectedWorkspaceIdFromHook } = useGetSelectedWorkspace();
    const { workspaceData, workspaceIsLoading } = useWorkspace();
    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
    const selectedWorkspace = workspaceData?.find((workspace) => workspace.id === selectedWorkspaceId) ?? workspaceData?.[0];
    const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem("theme") === "dark");
    const { getProfile, isPending: profileLoading } = useProfile();
    const navigate = useNavigate();
    useEffect(() => {
        document.documentElement.classList.toggle("dark", isDarkMode);
    }, [isDarkMode]);
    useEffect(() => {
        if (!error) return;
        const logoutToast = toast("Logout Failed", {
            actionProps: {
                onClick: () => {
                    toast.close(logoutToast);
                }
            },
            description: error.message,
            indicator: <CircleExclamationPoint />,
            variant: "danger",
            timeout: 3000
        });
    }, [error]);

    const getInitials = () => {
        const i = getProfile?.fullName.split(" ").map((name, index) => {
            if (index < 2) {
                const initial = name[0];
                return initial;
            }
            return "";
        })
        return i?.slice(0, 2).join("");
    }


    const toggleTheme = () => {
        localStorage.setItem("theme", isDarkMode ? "light" : "dark");
        setIsDarkMode(!isDarkMode);
    };
    return (
        <>
            <header className="cmp-admin-header">
                <div className="container">
                    <Link to="/app/dashboard" aria-label="Ledger home" className={workspaceData?.length || workspaceIsLoading ? "hidden lg:block" : ""}>
                        <img src="/logo.png" alt="Logo" className="dark:hidden" />
                        <img src="/logo-dark.png" alt="Logo" className="hidden dark:block" />
                    </Link>
                    <nav aria-label="Account and workspace" className={workspaceData?.length || workspaceIsLoading ? "min-w-0 flex-1 lg:flex-none" : ""}>
                        <ul className="cmp-admin-header__nav">
                            {workspaceIsLoading && <li className="cmp-admin-header__workspace"><Shimmer className="h-12 w-40 sm:w-56" /></li>}
                            {
                                !!workspaceData?.length && (
                                    <li className="cmp-admin-header__workspace">
                                        <Dropdown>
                                            <Dropdown.Trigger
                                                aria-label={`Select workspace: ${selectedWorkspace?.name}`}
                                                className="cmp-admin-header__workspace-trigger"
                                            >
                                                <span className="cmp-admin-header__workspace-icon"><Building2 size={18} aria-hidden="true" /></span>
                                                <span className="min-w-0 text-left">
                                                    <span className="cmp-admin-header__workspace-caption">Your workspace</span>
                                                    <span className="block truncate">{selectedWorkspace?.name}</span>
                                                </span>
                                                <ChevronDown size={16} className="shrink-0" />
                                            </Dropdown.Trigger>
                                            <Dropdown.Popover>
                                                <Dropdown.Menu
                                                    aria-label="Workspaces"
                                                    selectionMode="single"
                                                    selectedKeys={selectedWorkspace ? [selectedWorkspace.id] : []}
                                                >
                                                    {
                                                        workspaceData.map((workspace) => (
                                                            <Dropdown.Item
                                                                key={workspace.id}
                                                                id={workspace.id}
                                                                textValue={workspace.name}
                                                                onAction={() => {
                                                                    setSelectedWorkspaceId(workspace.id);
                                                                    setSelectedWorkspaceIdFromHook(workspace.id)
                                                                }}
                                                            >
                                                                {workspace.name}
                                                                <Dropdown.ItemIndicator />
                                                            </Dropdown.Item>
                                                        ))
                                                    }
                                                </Dropdown.Menu>
                                            </Dropdown.Popover>
                                        </Dropdown>
                                    </li>
                                )
                            }
                            <li>
                                <Button className="cmp-admin-header__theme" isIconOnly aria-label="Toggle dark mode" variant="tertiary" onClick={toggleTheme}>
                                    {
                                        isDarkMode ? <Sun size={16} className="text-white" /> : <Moon size={16} className="text-black" />
                                    }
                                </Button>
                            </li>
                            <li>
                                <Dropdown>
                                    <Dropdown.Trigger aria-label="Account menu" className="cmp-admin-header__account">
                                        <Avatar className="size-9 text-sm lg:size-8">
                                            {profileLoading ? <Shimmer className="size-full rounded-full" /> : getInitials()}
                                        </Avatar>
                                    </Dropdown.Trigger>
                                    <Dropdown.Popover>
                                        <Dropdown.Menu aria-label="Account">
                                            <Dropdown.Item textValue="In-hand salary" onAction={() => navigate("/app/salary")}>
                                                <Calculator size={16} />In-hand salary
                                            </Dropdown.Item>
                                            <Dropdown.Item textValue="Profile" onAction={() => navigate("/app/profile")}>
                                                <UserCog size={16} />Profile
                                            </Dropdown.Item>
                                            <Dropdown.Item textValue="Logout" onAction={() => onLogout()} isDisabled={isPending}>
                                                <LogOut size={16} />Logout
                                            </Dropdown.Item>
                                        </Dropdown.Menu>
                                    </Dropdown.Popover>
                                </Dropdown>
                            </li>
                        </ul>
                    </nav>
                </div>
            </header>
        </>
    )
}