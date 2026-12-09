import { ArrowRightLeft, LayoutDashboard, PiggyBank, SquareArrowLeftEnter, SquareArrowRightEnter } from "lucide-react";

export const adminSidebarLinks = [
    {
        to: "/app/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard
    },
    {
        to: "/app/transactions",
        label: "Transactions",
        icon: ArrowRightLeft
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
    }
];