import { Button, Chip, Input, Label, ListBox, Modal, Select, TextField, toast } from "@heroui/react";
import { Pause, Pencil, Play, Plus, Repeat2, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { budgetGroupLabels, budgetGroups } from "../../../@types/budget-group.type";
import type { WorkspaceType } from "../../../@types/workspace.type";
import { FinanceEntryForm } from "../../../components/finance-entry-form/finance-entry-form";
import { useRecurringPreview } from "../../../hooks/finance-preview.hook";
import { useGetSelectedWorkspace, useWorkspace } from "../../../hooks/workspace.hook";
import { financeKindLabels, getFinanceGroups, localDate } from "../../../libs/finance-preview";
import type { FinanceEntryValues, FinanceKind, RecurringTemplate } from "../../../libs/finance-preview";
import { getBudgetRule } from "../workspace/budget-rule";
import { extractApiErrorMessage } from "../../../libs/api";
import { canWorkspace } from "../../../libs/workspace-access";
import { PageHeader } from "../../../components/app/page-header/page-header";

export function Recurring() {
    const { workspaceData, workspaceError, workspaceIsLoading } = useWorkspace();
    const { selectedWorkspace } = useGetSelectedWorkspace();
    const workspace = workspaceData?.find((item) => item.id === selectedWorkspace) ?? workspaceData?.[0];
    if (workspaceError) return <p role="alert">{extractApiErrorMessage(workspaceError)}</p>;
    if (workspaceIsLoading) return <p role="status">Loading workspaces...</p>;
    if (!workspace) return <p role="alert">Select a workspace to manage recurring contributions.</p>;
    if (!canWorkspace(workspace, "recurring")) return <p role="alert">You do not have View access to recurring items.</p>;
    return <WorkspaceRecurring key={workspace.id} workspace={workspace} />;
}

function WorkspaceRecurring({ workspace }: { workspace: WorkspaceType }) {
    const canAdd = canWorkspace(workspace, "recurring", "add");
    const canEdit = canWorkspace(workspace, "recurring", "edit");
    const canDelete = canWorkspace(workspace, "recurring", "delete");
    const { recurring, saveTemplate: persistTemplate, deleteTemplate, isPending, isLoading, error } = useRecurringPreview(workspace.id);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState<RecurringTemplate | null>(null);
    const [templateToDelete, setTemplateToDelete] = useState<RecurringTemplate | null>(null);
    const [kind, setKind] = useState<FinanceKind>("expense");
    const [search, setSearch] = useState("");
    const rule = getBudgetRule(workspace);
    const groups = budgetGroups.filter((group) => rule?.data[group] !== undefined);
    const entryGroups = getFinanceGroups(kind, groups);
    const currency = workspace.currency ?? "INR";
    const money = (amount: number) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
    const searchTerm = search.trim().toLocaleLowerCase();
    const filtered = recurring.templates.filter((template) =>
        [template.name, template.notes, financeKindLabels[template.kind], template.kind === "income" ? "" : budgetGroupLabels[template.budgetGroup]]
            .some((value) => value.toLocaleLowerCase().includes(searchTerm))
    );
    const initialValues: FinanceEntryValues = {
        name: editingTemplate?.name ?? "",
        amount: editingTemplate ? String(editingTemplate.amount) : "",
        date: localDate(new Date()),
        budgetGroup: kind === "savings" ? "savings" : editingTemplate && !(kind === "expense" && editingTemplate.budgetGroup === "savings") ? editingTemplate.budgetGroup : entryGroups[0] ?? "needs",
        notes: editingTemplate?.notes ?? "",
    };

    const saveTemplate = async (values: FinanceEntryValues) => {
        if (isPending) return;
        if (kind !== "income" && !entryGroups.includes(values.budgetGroup)) {
            toast.warning("Choose a budget group included in the workspace rule.");
            return;
        }
        try {
            await persistTemplate({
                id: editingTemplate?.id,
                name: values.name,
                amount: Number(values.amount),
                notes: values.notes,
                budgetGroup: kind === "savings" ? "savings" : values.budgetGroup,
                kind,
                isActive: editingTemplate?.isActive ?? true,
            });
            setIsFormOpen(false);
            toast.success("Recurring item saved.");
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    };

    const toggleTemplate = async (template: RecurringTemplate) => {
        if (isPending) return;
        try {
            await persistTemplate({
                id: template.id, name: template.name, kind: template.kind, amount: template.amount,
                budgetGroup: template.budgetGroup, notes: template.notes, isActive: !template.isActive,
            });
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    };

    const confirmDelete = async () => {
        if (!templateToDelete || isPending) return;
        try {
            await deleteTemplate(templateToDelete.id);
            setTemplateToDelete(null);
            toast.success("Recurring item deleted.");
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    };

    if (error) return <p role="alert">{extractApiErrorMessage(error)}</p>;
    if (isLoading) return <p role="status">Loading recurring items...</p>;

    return (
        <div className="app-page">
            <PageHeader title="Recurring contributions" eyebrow="Monthly planning"
                description={<>{workspace.name} &middot; Plan salary, groceries, EMI, SIP, and other monthly items.</>}
                actions={canAdd && <Button variant="primary" isDisabled={isPending} onPress={() => { setEditingTemplate(null); setKind("expense"); setIsFormOpen(true); }}>
                    <Plus size={16} aria-hidden="true" />Add recurring item
                </Button>} />
            <div className="app-summary-grid grid grid-cols-3 gap-2 sm:gap-3">
                {[
                    { label: "Total templates", value: recurring.templates.length, detail: "Your repeatable monthly items" },
                    { label: "Active", value: recurring.templates.filter((template) => template.isActive).length, detail: "Available for cycle generation" },
                    { label: "Paused", value: recurring.templates.filter((template) => !template.isActive).length, detail: "Kept on file, not generated" },
                ].map(({ label, value, detail }) => <div key={label} className="app-stat">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
                    <p className="my-2 break-words text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">{value}</p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">{detail}</p>
                </div>)}
            </div>
            <details className="app-notice">
                <summary className="cursor-pointer font-semibold">How recurring entries work</summary>
                <p className="mt-3 text-xs leading-relaxed">Use <Link to="/app/dashboard" className="font-medium underline underline-offset-2">Generate recurring entries on the dashboard</Link> for your selected workspace cycle. Entries are dated on the cycle's first day, not charged automatically.</p>
                <p className="mt-2 text-xs leading-relaxed">Each active template applies once per cycle. Editing, pausing, or deleting a template does not change existing records. Include EMI in Needs; use Debt for additional loan repayments when available. Use Savings for SIP and other Financial Goals, without a duplicate expense.</p>
            </details>
            <section className="app-panel" aria-label="Monthly templates">
            <div className="app-panel-header">
                <div><p className="app-eyebrow">Your schedule</p><h2 className="app-panel-title">Monthly templates</h2><p className="app-panel-description">Manage what repeats each workspace cycle.</p></div>
                <TextField value={search} onChange={setSearch} className="w-full sm:max-w-xs">
                    <Label className="sr-only">Search recurring items</Label>
                    <Input type="search" placeholder="Search name, type, or notes" />
                </TextField>
            </div>
            {filtered.length === 0 ? (
                <div className="app-empty">
                    <Repeat2 size={24} aria-hidden="true" />
                    <h3 className="app-panel-title">{recurring.templates.length ? "No matching recurring items" : "No recurring items yet"}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Create your monthly items once, then apply them from the dashboard.</p>
                    {search && <Button variant="secondary" onPress={() => setSearch("")}>Clear search</Button>}
                </div>
            ) : (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] items-start gap-3" aria-label="Recurring items">
                    {filtered.map((template) => {
                        const invalid = template.kind !== "income" && !getFinanceGroups(template.kind, groups).includes(template.budgetGroup);
                        return (
                            <li key={template.id} className="min-w-0 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                                <div className="flex items-start gap-3">
                                    <span className="shrink-0 rounded-lg bg-blue-50 p-2 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Repeat2 size={16} aria-hidden="true" /></span>
                                    <div className="min-w-0 flex-1">
                                        <h3 className="m-0 break-words text-sm font-semibold">{template.name}</h3>
                                        <p className="mt-1 break-words text-xs text-gray-500 dark:text-gray-400">{financeKindLabels[template.kind]}{template.kind !== "income" && <> &middot; {budgetGroupLabels[template.budgetGroup]}</>}</p>
                                    </div>
                                    <Chip className={template.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}>{template.isActive ? "Active" : "Paused"}</Chip>
                                </div>
                                <p className="mt-3 break-words text-xl font-semibold tabular-nums tracking-tight">{money(template.amount)} <span className="text-xs font-normal tracking-normal text-gray-500 dark:text-gray-400">/ cycle</span></p>
                                {template.notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-600 dark:text-gray-400">{template.notes}</p>}
                                {invalid && <p role="alert" className="mt-2 text-sm text-amber-800 dark:text-amber-200">This group is not in the current rule. Edit or pause this item before generating.</p>}
                                {(canEdit || canDelete) && <div className="mt-3 flex items-center gap-1 border-t border-gray-100 pt-2 dark:border-gray-800">
                                    {canEdit && <Button variant="tertiary" size="sm" isDisabled={isPending} aria-label={`${template.isActive ? "Pause" : "Resume"} ${template.name}`} onPress={() => toggleTemplate(template)}>
                                        {template.isActive ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{template.isActive ? "Pause" : "Resume"}
                                    </Button>}
                                    <div className="ml-auto flex gap-1">
                                        {canEdit && <Button variant="tertiary" size="sm" isDisabled={isPending} isIconOnly aria-label={`Edit ${template.name}`} onPress={() => { setEditingTemplate(template); setKind(template.kind); setIsFormOpen(true); }}><Pencil size={16} aria-hidden="true" /></Button>}
                                        {canDelete && <Button variant="danger-soft" size="sm" isIconOnly aria-label={`Delete ${template.name}`} onPress={() => setTemplateToDelete(template)}><Trash2 size={16} aria-hidden="true" /></Button>}
                                    </div>
                                </div>}
                            </li>
                        );
                    })}
                </ul>
            )}
            </section>
            <p role="note" className="px-1 text-[11px] text-gray-500 dark:text-gray-400">Templates and generated records are saved to this workspace and remain available after reloading.</p>
            <Modal isOpen={isFormOpen && (editingTemplate ? canEdit : canAdd)} onOpenChange={setIsFormOpen}>
                <Modal.Backdrop>
                    <Modal.Container size="lg">
                        <Modal.Dialog>
                            <Modal.Header className="pr-16"><Modal.Heading>{editingTemplate ? "Edit recurring item" : "Add recurring item"}</Modal.Heading><Modal.CloseTrigger aria-label="Close recurring item form" /></Modal.Header>
                            <Modal.Body className="flex flex-col gap-4">
                                <Select value={kind} onChange={(value) => { if (value === "income" || value === "expense" || value === "savings") setKind(value); }} isRequired isDisabled={isPending}>
                                    <Label>Entry type</Label>
                                    <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                                    <Select.Popover>
                                        <ListBox>
                                            {(["income", "expense", "savings"] as const).map((value) => (
                                                <ListBox.Item id={value} key={value} textValue={financeKindLabels[value]}>{financeKindLabels[value]}<ListBox.ItemIndicator /></ListBox.Item>
                                            ))}
                                        </ListBox>
                                    </Select.Popover>
                                </Select>
                                <FinanceEntryForm key={`${editingTemplate?.id ?? "new"}-${kind}-${isFormOpen}`} kind={kind} initialValues={initialValues} groups={groups} currency={currency} isEditing={!!editingTemplate} isRecurring onSave={saveTemplate} onCancel={() => setIsFormOpen(false)} />
                            </Modal.Body>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
            <Modal isOpen={canDelete && !!templateToDelete} onOpenChange={(open) => { if (!open) setTemplateToDelete(null); }}>
                <Modal.Backdrop>
                    <Modal.Container size="sm">
                        <Modal.Dialog role="alertdialog">
                            <Modal.Header><Modal.Heading>Delete recurring item?</Modal.Heading></Modal.Header>
                            <Modal.Body><p>Delete "{templateToDelete?.name}"? Existing generated records will be kept.</p></Modal.Body>
                            <Modal.Footer>
                                <Button variant="secondary" autoFocus onPress={() => setTemplateToDelete(null)}>Cancel</Button>
                                <Button variant="danger" isDisabled={isPending} onPress={confirmDelete}>Confirm delete</Button>
                            </Modal.Footer>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
        </div>
    );
}
