import { Calculator, FolderUsers, LayoutDashboard, PiggyBank, Repeat2, SquareArrowLeftEnter, SquareArrowRightEnter, Users } from "lucide-react";

export const adminSidebarLinks = [
    {
        to: "/app/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard
    },
    {
        to: "/app/income",
        label: "Income",
        icon: SquareArrowRightEnter
    },
    {
        to: "/app/expenses",
        label: "Expenses",
        icon: SquareArrowLeftEnter
    },
    {
        to: "/app/savings",
        label: "Savings",
        icon: PiggyBank
    },
    {
        to: "/app/recurring",
        label: "Recurring",
        icon: Repeat2
    },
    {
        to: "/app/salary",
        label: "In-hand salary",
        icon: Calculator
    },
    {
        to: "/app/workspaces",
        label: "Workspaces",
        icon: FolderUsers
    },
    {
        to: "/app/members",
        label: "Members",
        icon: Users
    }
];