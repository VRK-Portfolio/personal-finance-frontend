import type { AccessAction, AccessModule, WorkspacePermissions } from "../@types/workspace-access.type";
import type { WorkspaceType } from "../@types/workspace.type";

export const permissionModules = [
    { key: "income", label: "Income" },
    { key: "expense", label: "Expenses" },
    { key: "savings", label: "Savings" },
    { key: "recurring", label: "Recurring" },
    { key: "workspace", label: "Workspace settings" },
] as const;
export const permissionActions = ["view", "add", "edit", "delete"] as const;

export function emptyPermissions(): WorkspacePermissions {
    const none = () => ({ view: false, add: false, edit: false, delete: false });
    return { income: none(), expense: none(), savings: none(), recurring: none(), workspace: { view: false, edit: false } };
}

export function canWorkspace(workspace: WorkspaceType | undefined, module: AccessModule, action: AccessAction = "view"): boolean {
    if (workspace?.access?.isOwner) return true;
    const permissions = workspace?.access?.permissions[module];
    return permissions?.view === true && action in permissions && Reflect.get(permissions, action) === true;
}

export function canNavigate(workspace: WorkspaceType | undefined, path: string, action: AccessAction = "view") {
    const modules: Record<string, AccessModule> = {
        "/app/income": "income", "/app/expenses": "expense", "/app/savings": "savings",
        "/app/recurring": "recurring", "/app/workspaces": "workspace",
    };
    if (path === "/app/members") return workspace?.access?.isOwner === true;
    const module = modules[path.split("?")[0]];
    return module ? canWorkspace(workspace, module, action) : true;
}
