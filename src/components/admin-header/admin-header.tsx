import { Link, useNavigate } from "react-router"
import './admin-header.css'
import { Avatar, Button, Dropdown, Modal, toast } from "@heroui/react"
import { useLogout } from "../../hooks/login.hook"
import { CircleExclamationPoint, LogOut, Moon, UserCog, Sun, Plus, ChevronDown, Building2 } from "lucide-react"
import { useEffect, useState } from "react"
import { useProfile } from "../../hooks/profile.hook"
import { CreateWorkspace } from "../create-workspace/create-workspace"
import { useWorkspace } from "../../hooks/workspace.hook"
export const AdminHeader = () => {
    const { onLogout, isPending, error } = useLogout();
    const { workspaceData } = useWorkspace();
    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
    const selectedWorkspace = workspaceData?.find((workspace) => workspace.id === selectedWorkspaceId) ?? workspaceData?.[0];
    const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem("theme") === "dark");
    const { getProfile } = useProfile();
    const [isModalOpen, setIsModalOpen] = useState(false);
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

    const handleLogout = async () => {
        const response = await onLogout();
        if (response.success) {
            navigate("/login");
        }
    };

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
                    <Link to="/app/dashboard">
                        <img src="/logo.png" alt="Logo" className="dark:hidden" />
                        <img src="/logo-dark.png" alt="Logo" className="hidden dark:block" />
                    </Link>
                    <nav>
                        <ul className="cmp-admin-header__nav">
                            {
                                !!workspaceData?.length && (
                                    <li>
                                        <Dropdown>
                                            <Dropdown.Trigger
                                                aria-label={`Select workspace: ${selectedWorkspace?.name}`}
                                                className="flex items-center gap-2 rounded-lg px-3 py-1 text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                                            >
                                                <Building2 size={16} className="shrink-0" />
                                                <span className="max-w-24 truncate sm:max-w-48">{selectedWorkspace?.name}</span>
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
                                                                onAction={() => setSelectedWorkspaceId(workspace.id)}
                                                            >
                                                                {workspace.name}
                                                                <Dropdown.ItemIndicator />
                                                            </Dropdown.Item>
                                                        ))
                                                    }
                                                    <Dropdown.Item id="create-workspace" textValue="Create Workspace" onAction={() => setIsModalOpen(true)}>
                                                        <Plus size={16} />
                                                        Create Workspace
                                                    </Dropdown.Item>
                                                </Dropdown.Menu>
                                            </Dropdown.Popover>
                                        </Dropdown>
                                    </li>
                                )
                            }
                            <li>
                                <Button className="rounded-full w-10 " isIconOnly aria-label="Toggle dark mode" variant="ghost" onClick={toggleTheme}>
                                    {
                                        isDarkMode ? <Sun size={16} className="text-white" /> : <Moon size={16} className="text-black" />
                                    }
                                </Button>
                            </li>
                            <li>
                                <Dropdown>
                                    <Dropdown.Trigger>
                                        <Avatar>
                                            {getInitials()}
                                        </Avatar>
                                    </Dropdown.Trigger>
                                    <Dropdown.Popover>
                                        <Dropdown.Menu>
                                            <Dropdown.Item>
                                                <Link to="/app/profile" className="flex flex-row gap-3">
                                                    <UserCog size={16} />Profile
                                                </Link>
                                            </Dropdown.Item>
                                            <Dropdown.Item onClick={handleLogout} isDisabled={isPending}>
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
            <Modal isOpen={isModalOpen} onOpenChange={setIsModalOpen}>
                <Modal.Backdrop>
                    <Modal.Container>
                        <Modal.Dialog aria-label="Create workspace">
                            <Modal.Body>
                                <CreateWorkspace onSuccess={() => setIsModalOpen(false)} />
                            </Modal.Body>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
        </>
    )
}