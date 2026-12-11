import { Modal } from "@heroui/react";
import { ChevronRight, MoreHorizontal, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router";
import { adminSidebarLinks } from "../admin-sidebar/sidebar";
import { useActiveWorkspace } from "../../../hooks/workspace.hook";
import { canNavigate } from "../../../libs/workspace-access";
import "./mobile-nav.css";

const bottomPaths = ["/app/dashboard", "/app/income", "/app/expenses"];
const bottomLinks = bottomPaths.flatMap((path) => adminSidebarLinks.filter((link) => link.to === path));
const moreLinks = adminSidebarLinks.filter((link) => !bottomPaths.includes(link.to));
const quickAddLinks = adminSidebarLinks
    .filter((link) => ["/app/income", "/app/expenses", "/app/savings"].includes(link.to))
    .map((link) => ({ ...link, to: `${link.to}?action=add`, label: link.label === "Expenses" ? "Expense" : link.label }));

function MobileNavLink({ link }: { link: typeof adminSidebarLinks[number] }) {
    return (
        <li>
            <NavLink to={link.to} className={({ isActive }) => `cmp-mobile-nav__link ${isActive ? "active" : ""}`}>
                <span className="cmp-mobile-nav__icon">
                    <link.icon size={22} aria-hidden="true" />
                </span>
                <span>{link.label === "Dashboard" ? "Home" : link.label}</span>
            </NavLink>
        </li>
    );
}

export const MobileNav = () => {
    const workspace = useActiveWorkspace();
    const [menu, setMenu] = useState<"add" | "more">("more");
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const { pathname } = useLocation();
    const isMoreActive = moreLinks.some((link) => pathname === link.to || pathname.startsWith(`${link.to}/`));
    const isAddOpen = isMenuOpen && menu === "add";
    const isMoreOpen = isMenuOpen && menu === "more";
    const allowedAddLinks = quickAddLinks.filter((link) => canNavigate(workspace, link.to, "add"));
    const allowedMoreLinks = moreLinks.filter((link) => canNavigate(workspace, link.to));
    const menuLinks = menu === "add" ? allowedAddLinks : allowedMoreLinks;
    const showMenu = (type: "add" | "more") => {
        setMenu(type);
        setIsMenuOpen(true);
    };

    useEffect(() => {
        const desktop = window.matchMedia("(min-width: 1024px)");
        const closeOnDesktop = (event: MediaQueryListEvent) => {
            if (event.matches) setIsMenuOpen(false);
        };
        desktop.addEventListener("change", closeOnDesktop);
        return () => desktop.removeEventListener("change", closeOnDesktop);
    }, []);

    return (
        <>
            <nav aria-label="Mobile navigation" className="cmp-mobile-nav">
                <ul className="cmp-mobile-nav__items">
                    {bottomLinks.slice(0, 2).map((link) => canNavigate(workspace, link.to) ? <MobileNavLink key={link.to} link={link} /> : <li key={link.to} aria-hidden="true" />)}
                    <li>
                        <button
                            type="button"
                            className={`cmp-mobile-nav__link cmp-mobile-nav__link--center ${isAddOpen ? "active" : ""}`}
                            aria-haspopup="dialog"
                            aria-expanded={isAddOpen}
                            disabled={allowedAddLinks.length === 0}
                            onClick={() => showMenu("add")}
                        >
                            <span className="cmp-mobile-nav__icon">
                                <Plus size={26} aria-hidden="true" />
                            </span>
                            <span>Add</span>
                        </button>
                    </li>
                    {bottomLinks.slice(2).map((link) => canNavigate(workspace, link.to) ? <MobileNavLink key={link.to} link={link} /> : <li key={link.to} aria-hidden="true" />)}
                    <li>
                        <button
                            type="button"
                            className={`cmp-mobile-nav__link ${isMoreActive || isMoreOpen ? "active" : ""}`}
                            aria-haspopup="dialog"
                            aria-expanded={isMoreOpen}
                            disabled={allowedMoreLinks.length === 0}
                            onClick={() => showMenu("more")}
                        >
                            <span className="cmp-mobile-nav__icon">
                                <MoreHorizontal size={22} aria-hidden="true" />
                            </span>
                            <span>More</span>
                        </button>
                    </li>
                </ul>
            </nav>
            <Modal isOpen={isMenuOpen} onOpenChange={setIsMenuOpen}>
                <Modal.Backdrop>
                    <Modal.Container placement="bottom" size="sm">
                        <Modal.Dialog>
                            <Modal.Header className="flex-row items-center justify-between">
                                <Modal.Heading>{menu === "add" ? "Add a record" : "More"}</Modal.Heading>
                                <Modal.CloseTrigger aria-label={menu === "add" ? "Close add menu" : "Close more menu"} />
                            </Modal.Header>
                            <Modal.Body className="pb-[max(1rem,env(safe-area-inset-bottom))]">
                                <nav aria-label={menu === "add" ? "Add record type" : "More navigation"}>
                                    <ul className="flex flex-col gap-1">
                                        {menuLinks.map((link) => (
                                            <li key={link.to}>
                                                <NavLink
                                                    to={link.to}
                                                    onClick={() => setIsMenuOpen(false)}
                                                    className={({ isActive }) => `cmp-mobile-nav__menu-link ${isActive ? "active" : ""}`}
                                                >
                                                    <span className="cmp-mobile-nav__menu-icon"><link.icon size={20} aria-hidden="true" /></span>
                                                    <span className="flex-1">{link.label}</span>
                                                    <ChevronRight size={16} aria-hidden="true" />
                                                </NavLink>
                                            </li>
                                        ))}
                                    </ul>
                                </nav>
                            </Modal.Body>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
        </>
    );
};
