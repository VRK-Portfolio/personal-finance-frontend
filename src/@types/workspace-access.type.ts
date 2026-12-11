import { z } from "zod";

const modulePermissionsSchema = z.object({
    view: z.boolean(),
    add: z.boolean(),
    edit: z.boolean(),
    delete: z.boolean(),
});

export const workspacePermissionsSchema = z.object({
    income: modulePermissionsSchema,
    expense: modulePermissionsSchema,
    savings: modulePermissionsSchema,
    recurring: modulePermissionsSchema,
    workspace: modulePermissionsSchema.pick({ view: true, edit: true }),
});

export const workspaceAccessSchema = z.object({
    isOwner: z.boolean(),
    permissions: workspacePermissionsSchema,
});

export type WorkspacePermissions = z.infer<typeof workspacePermissionsSchema>;
export type AccessModule = keyof WorkspacePermissions;
export type AccessAction = keyof z.infer<typeof modulePermissionsSchema>;

export type WorkspaceMemberUser = { id: string; fullName: string; email: string };
export type WorkspaceMember = {
    id: string;
    userId: string;
    user: WorkspaceMemberUser;
    permissions: WorkspacePermissions;
    createdAt: string;
};
export type WorkspaceMembers = { owner: WorkspaceMemberUser; members: WorkspaceMember[] };
