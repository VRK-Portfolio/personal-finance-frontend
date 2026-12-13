import { Button, Chip, Input, Label, ListBox, Modal, Select, TextField, toast } from "@heroui/react";
import { Pause, Pencil, Play, Plus, Repeat2, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { budgetGroupLabels, budgetGroups } from "../../../@types/budget-group.type";
import type { WorkspaceType } from "../../../@types/workspace.type";
import { FinanceEntryForm } from "../../../components/finance-entry-form/finance-entry-form";
import { RecurringAllotments } from "../../../components/recurring-allotments/recurring-allotments";
import { useCurrentWorkspaceCycle, useRecurringPreview } from "../../../hooks/finance-preview.hook";
import { useGetSelectedWorkspace, useWorkspace } from "../../../hooks/workspace.hook";
import { financeKindLabels, getFinanceGroups, localDate } from "../../../libs/finance-preview";
import type { FinanceDateRange, FinanceEntryValues, FinanceKind, RecurringTemplate, RecurringTemplateDefaults } from "../../../libs/finance-preview";
import { recurringPaymentLabels } from "../../../libs/recurring-payments";
import { getBudgetRule } from "../workspace/budget-rule";
import { extractApiErrorMessage } from "../../../libs/api";
import { canWorkspace } from "../../../libs/workspace-access";
import { PageHeader } from "../../../components/app/page-header/page-header";
import { AppPageSkeleton } from "../../../components/app/app-loading/app-loading";

export function Recurring() {
    const { workspaceData, workspaceError, workspaceIsLoading } = useWorkspace();
    const { selectedWorkspace } = useGetSelectedWorkspace();
    const workspace = workspaceData?.find((item) => item.id === selectedWorkspace) ?? workspaceData?.[0];
    if (workspaceError) return <p role="alert">{extractApiErrorMessage(workspaceError)}</p>;
    if (workspaceIsLoading) return <AppPageSkeleton variant="recurring" />;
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
    const currentCycle = useCurrentWorkspaceCycle(workspace.cycleStartDate ?? 1);
    const [selectedCycle, setSelectedCycle] = useState<FinanceDateRange | null>(null);
    const cycle = selectedCycle ?? currentCycle;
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

    const saveTemplate = async (values: FinanceEntryValues, defaults?: RecurringTemplateDefaults) => {
        if (isPending) return;
        if (kind !== "income" && !entryGroups.includes(values.budgetGroup)) {
            toast.warning("Choose a budget group included in the workspace rule.");
            return;
        }
        try {
            await persistTemplate({
                id: editingTemplate?.id, name: values.name, amount: Number(values.amount), notes: values.notes,
                budgetGroup: kind === "savings" ? "savings" : values.budgetGroup,
                kind, isActive: editingTemplate?.isActive ?? true,
                ...defaults,
            });
            setIsFormOpen(false);
            toast.success("Recurring item saved. New cycle allotments will use its default status.");
        } catch (error) { toast.warning(extractApiErrorMessage(error)); }
    };
    const toggleTemplate = async (template: RecurringTemplate) => {
        if (isPending) return;
        try {
            await persistTemplate({
                id: template.id, name: template.name, kind: template.kind, amount: template.amount,
                budgetGroup: template.budgetGroup, notes: template.notes, isActive: !template.isActive,
            });
        } catch (error) { toast.warning(extractApiErrorMessage(error)); }
    };
    const confirmDelete = async () => {
        if (!templateToDelete || isPending) return;
        try {
            await deleteTemplate(templateToDelete.id);
            setTemplateToDelete(null);
            toast.success("Recurring item deleted.");
        } catch (error) { toast.warning(extractApiErrorMessage(error)); }
    };

    if (error) return <p role="alert">{extractApiErrorMessage(error)}</p>;
    if (isLoading) return <AppPageSkeleton variant="recurring" />;
    return (
        <div className="app-page">
            <PageHeader title="Recurring contributions" eyebrow="Monthly planning"
                description={<>{workspace.name} &middot; Set default payment statuses once, then create cycle allotments together.</>}
                actions={canAdd && <Button variant="primary" isDisabled={isPending} onPress={() => { setEditingTemplate(null); setKind("expense"); setIsFormOpen(true); }}><Plus size={16} aria-hidden="true" />Add recurring item</Button>} />
            <details className="app-notice">
                <summary className="cursor-pointer font-semibold">How allotments and actuals work</summary>
                <p className="mt-3 text-xs leading-relaxed">Templates define allotted maximums and a default payment or receipt status. Choose Paid, Partial with an amount, or Yet to pay when creating or editing a template. Create saved workspace allotments below or from <Link to="/app/dashboard" className="font-medium underline underline-offset-2">Recurring contributions on the dashboard</Link> to initialize all new items together, without opening each status modal. Paid and partial actuals immediately appear in the matching records and totals. Only remaining amounts stay planned; unpaid items do not count. Confirm paid items optionally records confirmation without duplicating amounts. All changes use the workspace API.</p>
                <p className="mt-2 text-xs leading-relaxed">Each active template is allotted once per cycle. Defaults apply to every newly created cycle, not existing allotments. Allotments keep a snapshot of their original amount; later template edits, pausing, or deletion do not change them. Saved statuses and applied amounts are shared with authorized workspace members.</p>
            </details>
            <section className="app-panel" aria-label="Recurring allotments and actuals">
                <RecurringAllotments workspace={workspace} templates={recurring.templates} cycle={cycle} onCycleChange={next => setSelectedCycle(next.start === currentCycle.start ? null : next)} />
            </section>
            <section className="app-panel" aria-label="Monthly templates">
                <div className="app-panel-header">
                    <div><p className="app-eyebrow">Plan future cycles</p><h2 className="app-panel-title">Monthly templates</h2><p className="app-panel-description">Set allotted maximums and starting statuses for new cycles. Paid and partial actuals count when cycle allotments are created; template amounts alone remain plans. {recurring.templates.filter(template => template.isActive).length} active &middot; {recurring.templates.filter(template => !template.isActive).length} paused.</p></div>
                    <TextField value={search} onChange={setSearch} className="w-full sm:max-w-xs"><Label className="sr-only">Search recurring items</Label><Input type="search" placeholder="Search name, type, or notes" /></TextField>
                </div>
                {filtered.length === 0 ? <div className="app-empty">
                    <Repeat2 size={24} aria-hidden="true" /><h3 className="app-panel-title">{recurring.templates.length ? "No matching recurring items" : "No recurring items yet"}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Create monthly templates with default payment statuses, then initialize a cycle together.</p>
                    {search && <Button variant="secondary" onPress={() => setSearch("")}>Clear search</Button>}
                </div> : <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] items-start gap-3" aria-label="Recurring items">
                    {filtered.map(template => {
                        const invalid = template.kind !== "income" && !getFinanceGroups(template.kind, groups).includes(template.budgetGroup);
                        return <li key={template.id} className="min-w-0 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                            <div className="flex items-start gap-3">
                                <span className="shrink-0 rounded-lg bg-blue-50 p-2 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Repeat2 size={16} aria-hidden="true" /></span>
                                <div className="min-w-0 flex-1"><h3 className="m-0 break-words text-sm font-semibold">{template.name}</h3><p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{financeKindLabels[template.kind]}{template.kind !== "income" && <> &middot; {budgetGroupLabels[template.budgetGroup]}</>}</p></div>
                                <Chip className={template.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}>{template.isActive ? "Active" : "Paused"}</Chip>
                            </div>
                            <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400">Planned allotment / cycle</p><p className="mt-1 break-words text-xl font-semibold tabular-nums">{money(template.amount)}</p>
                            <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">Default each cycle: <strong>{recurringPaymentLabels(template.kind)[template.defaultPaymentStatus ?? "unpaid"]}</strong>{template.defaultPaymentStatus === "partial" && <> &middot; {money(template.defaultPartialAmount ?? 0)}</>}</p>
                            {template.notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-600 dark:text-gray-400">{template.notes}</p>}
                            {invalid && <p role="alert" className="mt-2 text-sm text-amber-800 dark:text-amber-200">This group is not in the current rule. Edit or pause this item before allotting.</p>}
                            {(canEdit || canDelete) && <div className="mt-3 flex items-center gap-1 border-t border-gray-100 pt-2 dark:border-gray-800">
                                {canEdit && <Button variant="tertiary" size="sm" isDisabled={isPending} aria-label={`${template.isActive ? "Pause" : "Resume"} ${template.name}`} onPress={() => toggleTemplate(template)}>{template.isActive ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{template.isActive ? "Pause" : "Resume"}</Button>}
                                <div className="ml-auto flex gap-1">
                                    {canEdit && <Button variant="tertiary" size="sm" isDisabled={isPending} isIconOnly aria-label={`Edit ${template.name}`} onPress={() => { setEditingTemplate(template); setKind(template.kind); setIsFormOpen(true); }}><Pencil size={16} aria-hidden="true" /></Button>}
                                    {canDelete && <Button variant="danger-soft" size="sm" isIconOnly aria-label={`Delete ${template.name}`} onPress={() => setTemplateToDelete(template)}><Trash2 size={16} aria-hidden="true" /></Button>}
                                </div>
                            </div>}
                        </li>;
                    })}
                </ul>}
            </section>
            <p role="note" className="px-1 text-[11px] text-gray-500 dark:text-gray-400">Templates, cycle allotments, statuses, and paid submissions are saved to the API. Ordinary finance records are not rewritten by recurring updates.</p>
            <Modal isOpen={isFormOpen && (editingTemplate ? canEdit : canAdd)} onOpenChange={setIsFormOpen}>
                <Modal.Backdrop><Modal.Container size="lg"><Modal.Dialog>
                    <Modal.Header className="pr-16"><Modal.Heading>{editingTemplate ? "Edit recurring item" : "Add recurring item"}</Modal.Heading><Modal.CloseTrigger aria-label="Close recurring item form" /></Modal.Header>
                    <Modal.Body className="flex flex-col gap-4">
                        <Select value={kind} onChange={value => { if (value === "income" || value === "expense" || value === "savings") setKind(value); }} isRequired isDisabled={isPending}>
                            <Label>Entry type</Label><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                            <Select.Popover><ListBox>{(["income", "expense", "savings"] as const).map(value => <ListBox.Item id={value} key={value} textValue={financeKindLabels[value]}>{financeKindLabels[value]}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover>
                        </Select>
                        <FinanceEntryForm key={`${editingTemplate?.id ?? "new"}-${kind}-${isFormOpen}`} kind={kind} initialValues={initialValues} groups={groups} currency={currency} isEditing={!!editingTemplate} isRecurring
                            recurringDefaults={{ defaultPaymentStatus: editingTemplate?.defaultPaymentStatus ?? "unpaid", defaultPartialAmount: editingTemplate?.defaultPartialAmount ?? 0 }}
                            onSave={saveTemplate} onCancel={() => setIsFormOpen(false)} />
                    </Modal.Body>
                </Modal.Dialog></Modal.Container></Modal.Backdrop>
            </Modal>
            <Modal isOpen={canDelete && !!templateToDelete} onOpenChange={open => { if (!open) setTemplateToDelete(null); }}>
                <Modal.Backdrop><Modal.Container size="sm"><Modal.Dialog role="alertdialog">
                    <Modal.Header><Modal.Heading>Delete recurring item?</Modal.Heading></Modal.Header><Modal.Body><p>Delete "{templateToDelete?.name}"? Existing cycle allotments, actuals, and finance records will be kept.</p></Modal.Body>
                    <Modal.Footer><Button variant="secondary" autoFocus onPress={() => setTemplateToDelete(null)}>Cancel</Button><Button variant="danger" isDisabled={isPending} onPress={confirmDelete}>Confirm delete</Button></Modal.Footer>
                </Modal.Dialog></Modal.Container></Modal.Backdrop>
            </Modal>
        </div>
    );
}
