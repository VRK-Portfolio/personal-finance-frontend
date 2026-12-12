import { Button, Chip, Form, Input, Label, Modal, TextField, toast } from "@heroui/react";
import { Pencil, Search, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import type { AccessAction, AccessModule, WorkspaceMember, WorkspaceMemberUser, WorkspacePermissions } from "../../../@types/workspace-access.type";
import { useGetSelectedWorkspace, useWorkspace } from "../../../hooks/workspace.hook";
import { useWorkspaceMembers } from "../../../hooks/workspace-members.hook";
import { extractApiErrorMessage } from "../../../libs/api";
import { emptyPermissions, permissionActions, permissionModules } from "../../../libs/workspace-access";
import { PageHeader } from "../../../components/app/page-header/page-header";
import { AppPageSkeleton, Shimmer } from "../../../components/app/app-loading/app-loading";

function PermissionEditor({ value, onChange, disabled }: { value: WorkspacePermissions; onChange: (permissions: WorkspacePermissions) => void; disabled: boolean }) {
    const change = (module: AccessModule, action: AccessAction, checked: boolean) => {
        const next = structuredClone(value);
        const permissions = next[module];
        if (action in permissions) Reflect.set(permissions, action, checked);
        if (checked && action !== "view") permissions.view = true;
        if (!checked && action === "view") {
            for (const key of Object.keys(permissions)) Reflect.set(permissions, key, false);
        }
        onChange(next);
    };
    return (
        <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-3">
            <legend className="mb-2 text-sm font-semibold">Module access</legend>
            <p className="text-xs text-gray-500 dark:text-gray-400">Add, Edit, and Delete require View. Only owners can delete workspaces or manage members. Recurring generation also requires Add access to each destination module.</p>
            {permissionModules.map(({ key, label }) => (
                <fieldset key={key} className="min-w-0 rounded-xl border border-gray-200 bg-gray-50/40 p-3 dark:border-gray-800 dark:bg-gray-950/30">
                    <legend className="px-1 text-sm font-medium">{label}</legend>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {permissionActions.filter((action) => action in value[key]).map((action) => (
                            <label key={action} className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
                                <input type="checkbox" className="size-4 accent-blue-700" aria-label={`${label}: ${action}`} checked={Reflect.get(value[key], action) === true} onChange={(event) => change(key, action, event.target.checked)} />
                                <span className="capitalize">{action}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>
            ))}
        </fieldset>
    );
}

export function Members() {
    const { workspaceData, workspaceError, workspaceIsLoading } = useWorkspace();
    const { selectedWorkspace } = useGetSelectedWorkspace();
    const workspace = workspaceData?.find((item) => item.id === selectedWorkspace) ?? workspaceData?.[0];
    if (workspaceError) return <p role="alert">{extractApiErrorMessage(workspaceError)}</p>;
    if (workspaceIsLoading) return <AppPageSkeleton variant="members" />;
    if (!workspace) return <p role="alert">Select a workspace to manage members.</p>;
    if (!workspace.access?.isOwner) return <p role="alert">Only the workspace owner can manage members.</p>;
    return <WorkspaceMembers key={workspace.id} workspaceId={workspace.id} workspaceName={workspace.name} />;
}

function WorkspaceMembers({ workspaceId, workspaceName }: { workspaceId: string; workspaceName: string }) {
    const { data, error, isLoading, refetch, search, save, remove } = useWorkspaceMembers(workspaceId);
    const [email, setEmail] = useState("");
    const [candidate, setCandidate] = useState<(WorkspaceMemberUser & { isMember: boolean }) | null>(null);
    const [searchedEmail, setSearchedEmail] = useState<string | null>(null);
    const [searchError, setSearchError] = useState<string | null>(null);
    const [editing, setEditing] = useState<{ user: WorkspaceMemberUser; memberId?: string } | null>(null);
    const [permissions, setPermissions] = useState<WorkspacePermissions>(emptyPermissions);
    const [removing, setRemoving] = useState<WorkspaceMember | null>(null);
    const pending = save.isPending || remove.isPending;
    const findUser = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const query = email.trim();
        if (search.isPending) return;
        setCandidate(null);
        setSearchedEmail(null);
        if (!z.email().safeParse(query).success) {
            setSearchError("Enter a complete, valid email address.");
            return;
        }
        setSearchError(null);
        try {
            const user = await search.mutateAsync(query);
            setCandidate(user);
            setSearchedEmail(query);
        } catch (error) {
            setSearchError(extractApiErrorMessage(error));
        }
    };
    const saveMember = async () => {
        if (!editing || pending) return;
        try {
            await save.mutateAsync({ id: editing.memberId, userId: editing.user.id, permissions });
            setEditing(null);
            setCandidate(null);
            setSearchedEmail(null);
            toast.success(editing.memberId ? "Member access updated." : "Member added. They can access this workspace immediately.");
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    };
    const removeMember = async () => {
        if (!removing || pending) return;
        try {
            await remove.mutateAsync(removing.id);
            setRemoving(null);
            setCandidate(null);
            setSearchedEmail(null);
            toast.success("Member access removed.");
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    };
    if (isLoading) return <AppPageSkeleton variant="members" />;
    if (error) return <div role="alert"><p>{extractApiErrorMessage(error)}</p><Button variant="secondary" onPress={() => void refetch()}>Retry</Button></div>;
    return (
        <div className="app-page">
            <PageHeader title="Workspace members" eyebrow="Sharing & access" description={<>{workspaceName} &middot; Share your workspace with the right level of access.</>} />
            <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <section aria-label="Invite a member" className="app-panel">
                <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><UserPlus size={20} aria-hidden="true" /></div>
                <h2 className="app-panel-title">Invite a member</h2>
                <p className="mb-5 mt-2 text-sm leading-relaxed text-gray-500 dark:text-gray-400">Search by the full email address of a registered user, then choose their access.</p>
                <Form onSubmit={findUser} validationBehavior="aria" className="flex flex-col items-stretch gap-3">
                    <TextField value={email} onChange={(value) => {
                        setEmail(value);
                        setCandidate(null);
                        setSearchedEmail(null);
                        setSearchError(null);
                    }} isDisabled={search.isPending} className="min-w-0 flex-1" isInvalid={!!searchError}>
                        <Label>Email address</Label>
                        <Input type="email" placeholder="member@example.com" autoComplete="off" />
                    </TextField>
                    <Button type="submit" variant="primary" className="self-start" isDisabled={search.isPending || pending}><Search size={16} aria-hidden="true" />{search.isPending ? "Searching..." : "Search user"}</Button>
                </Form>
                {searchError && <p role="alert" className="mt-3 text-sm text-danger">{searchError}</p>}
                {search.isPending && <div role="status" aria-busy="true" className="mt-4 rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                    <span className="sr-only">Loading member search result</span>
                    <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-2"><Shimmer className="h-4 w-40" /><Shimmer className="h-3 w-48" /></div>
                        <Shimmer className="h-9 w-28" />
                    </div>
                </div>}
                {searchedEmail && !candidate && <p role="status" className="mt-4 text-sm text-gray-600 dark:text-gray-400">No other registered user found for {searchedEmail}. Check the address or ask them to register first.</p>}
                {candidate && (
                    <div role="status" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                        <div className="min-w-0"><p className="break-words font-medium">{candidate.fullName}</p><p className="break-all text-sm text-gray-500 dark:text-gray-400">{candidate.email}</p></div>
                        {candidate.isMember || data?.members.some((member) => member.userId === candidate.id)
                            ? <Chip>Already a member</Chip>
                            : <Button isDisabled={pending} onPress={() => { setPermissions(emptyPermissions()); setEditing({ user: candidate }); }}>Set access</Button>}
                    </div>
                )}
                <p className="mt-5 border-t border-gray-100 pt-4 text-xs leading-relaxed text-gray-500 dark:border-gray-800 dark:text-gray-400">Access takes effect immediately. No invitation email or acceptance is required. Only owners can manage members.</p>
            </section>
            <section aria-label="Workspace member list" className="app-panel flex flex-col gap-4">
                <div><p className="app-eyebrow">People in this workspace</p><h2 className="app-panel-title">Members <span className="ml-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">{(data?.members.length ?? 0) + 1}</span></h2></div>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                    <div className="min-w-0"><p className="break-words font-medium">{data?.owner.fullName}</p><p className="break-all text-sm text-gray-500 dark:text-gray-400">{data?.owner.email}</p></div>
                    <Chip><ShieldCheck size={14} aria-hidden="true" />Owner &middot; Full access</Chip>
                </div>
                {!data?.members.length && <p className="app-empty text-sm text-gray-500 dark:text-gray-400">You are the only member. Search an email to share this workspace.</p>}
                <ul className="flex min-w-0 flex-col gap-3">
                    {data?.members.map((member) => (
                        <li key={member.id} className="min-w-0 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0"><p className="break-words font-medium">{member.user.fullName}</p><p className="break-all text-sm text-gray-500 dark:text-gray-400">{member.user.email}</p></div>
                                <div className="flex flex-wrap gap-2">
                                    <Button variant="secondary" size="sm" isDisabled={pending} aria-label={`Edit access for ${member.user.email}`} onPress={() => { setPermissions(structuredClone(member.permissions)); setEditing({ user: member.user, memberId: member.id }); }}><Pencil size={14} aria-hidden="true" />Edit access</Button>
                                    <Button variant="danger-soft" size="sm" isDisabled={pending} aria-label={`Remove ${member.user.email}`} onPress={() => setRemoving(member)}><Trash2 size={14} aria-hidden="true" />Remove</Button>
                                </div>
                            </div>
                            <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-gray-100 pt-4 text-xs dark:border-gray-800 sm:grid-cols-2">
                                {permissionModules.map(({ key, label }) => (
                                    <div key={key}><dt className="font-medium">{label}</dt><dd className="capitalize text-gray-500 dark:text-gray-400">{permissionActions.filter((action) => Reflect.get(member.permissions[key], action) === true).join(", ") || "No access"}</dd></div>
                                ))}
                            </dl>
                        </li>
                    ))}
                </ul>
            </section>
            </div>
            <Modal isOpen={!!editing} onOpenChange={(open) => { if (!open && !pending) setEditing(null); }}>
                <Modal.Backdrop isDismissable={!pending} isKeyboardDismissDisabled={pending}>
                    <Modal.Container size="lg">
                        <Modal.Dialog aria-label="Member access">
                            <Modal.Header className="pr-16"><Modal.Heading>{editing?.memberId ? "Edit member access" : "Invite workspace member"}</Modal.Heading><Modal.CloseTrigger aria-label="Close member access" isDisabled={pending} /></Modal.Header>
                            <Modal.Body className="flex flex-col gap-4">
                                <p className="break-all text-sm">{editing?.user.fullName} &middot; {editing?.user.email}</p>
                                <PermissionEditor value={permissions} onChange={setPermissions} disabled={pending} />
                                {!permissionModules.some(({ key }) => permissions[key].view) && <p role="status" className="text-sm text-gray-500 dark:text-gray-400">Select View access for at least one module to continue.</p>}
                            </Modal.Body>
                            <Modal.Footer>
                                <Button variant="secondary" isDisabled={pending} onPress={() => setEditing(null)}>Cancel</Button>
                                <Button isDisabled={pending || !permissionModules.some(({ key }) => permissions[key].view)} onPress={saveMember}>{pending ? "Saving..." : editing?.memberId ? "Save access" : "Grant access"}</Button>
                            </Modal.Footer>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
            <Modal isOpen={!!removing} onOpenChange={(open) => { if (!open && !pending) setRemoving(null); }}>
                <Modal.Backdrop isDismissable={!pending} isKeyboardDismissDisabled={pending}>
                    <Modal.Container size="sm">
                        <Modal.Dialog role="alertdialog">
                            <Modal.Header><Modal.Heading>Remove member?</Modal.Heading></Modal.Header>
                            <Modal.Body><p className="break-words">Remove {removing?.user.email} from this workspace? Their records will be kept, but their access will end immediately.</p></Modal.Body>
                            <Modal.Footer><Button variant="secondary" autoFocus isDisabled={pending} onPress={() => setRemoving(null)}>Cancel</Button><Button variant="danger" isDisabled={pending} onPress={removeMember}>{pending ? "Removing..." : "Remove access"}</Button></Modal.Footer>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
        </div>
    );
}
