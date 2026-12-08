import { Link, useNavigate } from "react-router"
import './admin-header.css'
import { Avatar, Button, Dropdown, toast } from "@heroui/react"
import { useLogout } from "../../hooks/login.hook"
import { CircleExclamationPoint, LogOut, Moon, UserCog, Sun } from "lucide-react"
import { useEffect, useState } from "react"
import { useProfile } from "../../hooks/profile.hook"
export const AdminHeader = () => {
    const {onLogout, isPending, error} = useLogout();
    const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem("theme") === "dark");
    const { getProfile } = useProfile();
    const navigate = useNavigate();
    useEffect(() => {
        document.documentElement.classList.toggle("dark", isDarkMode);
    }, [isDarkMode]);
    useEffect(() => {
        if(!error) return;
        const logoutToast = toast("Logout Failed", {
            actionProps: {
                onClick: () => {
                    toast.close(logoutToast);
                }
            },
            description: error.message,
            indicator: <CircleExclamationPoint/>,
            variant: "danger",
            timeout: 3000
        });
    }, [error]);

    const handleLogout = async () => {
        const response = await onLogout();
        if(response.success) {
            navigate("/login");
        }
    };

    const getInitials = () => {
        const i = getProfile?.fullName.split(" ").map((name, index) => {
            if(index < 2) {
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
                                                   <UserCog  size={16}/>Profile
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

        </>
    )
}