import { Button, Chip, Input, Label, Modal, TextField, toast } from "@heroui/react";
import { ArrowDownLeft, ArrowUpRight, CreditCard, Home, Pencil, Plus, Search, ShoppingBag, Target, Trash2, Wallet } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { budgetGroupLabels, budgetGroups } from "../../../@types/budget-group.type";
import type { WorkspaceType } from "../../../@types/workspace.type";
import { FinanceEntryForm } from "../../../components/finance-entry-form/finance-entry-form";
import { RecordDateFilter } from "../../../components/record-date-filter/record-date-filter";
import { useFinanceEntries, useFinanceMutations } from "../../../hooks/finance-preview.hook";
import { useGetSelectedWorkspace, useWorkspace } from "../../../hooks/workspace.hook";
import { budgetAmount, displayFinanceDate, financeDateRangeSchema, getFinanceGroups, getWorkspaceCycle, localDate, sumEntryAmounts } from "../../../libs/finance-preview";
import type { BudgetGroup, FinanceDateRange, FinanceEntry, FinanceEntryValues, FinanceKind } from "../../../libs/finance-preview";
import { getBudgetRule, getConfiguredBudgetTargets } from "../workspace/budget-rule";
import { extractApiErrorMessage } from "../../../libs/api";
import { canWorkspace } from "../../../libs/workspace-access";
import { PageHeader } from "../../../components/app/page-header/page-header";
import { useRecurringFinance } from "../../../hooks/recurring-payments.hook";
import { RecurringFinance } from "../../../components/recurring-finance/recurring-finance";
import { recurringPaymentLabels } from "../../../libs/recurring-payments";
import { AppPageSkeleton } from "../../../components/app/app-loading/app-loading";

const groupStyles = {
    needs: { Icon: Home, color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200", bar: "bg-blue-600" },
    wants: { Icon: ShoppingBag, color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200", bar: "bg-purple-600" },
    savings: { Icon: Target, color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200", bar: "bg-emerald-600" },
    debt: { Icon: CreditCard, color: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200", bar: "bg-amber-600" },
} satisfies Record<BudgetGroup, { Icon: typeof Home; color: string; bar: string }>;

function SummaryCard({ label, value, detail, color }: { label: string; value: string; detail: string; color: string }) {
    return (
        <section className="app-stat" aria-label={label}>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
            <p className={`finance-stat-value my-2 break-words font-semibold tabular-nums tracking-tight ${color}`}>{value}</p>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">{detail}</p>
        </section>
    );
}

function FinancePage({ kind }: { kind: FinanceKind }) {
    const { workspaceData, workspaceError, workspaceIsLoading } = useWorkspace();
    const { selectedWorkspace } = useGetSelectedWorkspace();
    const workspace = workspaceData?.find((item) => item.id === selectedWorkspace) ?? workspaceData?.[0];

    if (workspaceError) return <p role="alert">{extractApiErrorMessage(workspaceError)}</p>;
    if (workspaceIsLoading) return <AppPageSkeleton variant="finance" />;
    if (!workspace) return <p role="alert">Select a workspace to view your records.</p>;
    if (!canWorkspace(workspace, kind)) return <p role="alert">You do not have View access to this module.</p>;
    return <WorkspaceFinance key={`${workspace.id}-${kind}`} workspace={workspace} kind={kind} />;
}

function WorkspaceFinance({ workspace, kind }: { workspace: WorkspaceType; kind: FinanceKind }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const { key: locationKey } = useLocation();
    const [closedQuickAddKey, setClosedQuickAddKey] = useState<string | null>(null);
    const { entries, isLoading, error } = useFinanceEntries(workspace.id);
    const { allotments, isLoading: recurringLoading, error: recurringError } = useRecurringFinance(workspace);
    const { saveEntry: persistEntry, deleteEntry: removeEntry, isPending } = useFinanceMutations(workspace.id);
    const [selectedDates, setSelectedDates] = useState<FinanceDateRange | null>(null);
    const [search, setSearch] = useState("");
    const [groupFilter, setGroupFilter] = useState<BudgetGroup | "all">("all");
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingEntry, setEditingEntry] = useState<FinanceEntry | null>(null);
    const [entryToDelete, setEntryToDelete] = useState<FinanceEntry | null>(null);
    const isIncome = kind === "income";
    const isSavings = kind === "savings";
    const title = isIncome ? "Income" : isSavings ? "Savings" : "Expenses";
    const entryLabel = isIncome ? "income" : isSavings ? "contribution" : "expense";
    const recordTitle = isIncome ? "Income" : isSavings ? "Savings" : "Expense";
    const EntryIcon = isIncome ? ArrowDownLeft : isSavings ? Target : ArrowUpRight;
    const currency = workspace.currency ?? "INR";
    const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
    const incomeTarget = workspace.incomePerMonth ?? 0;
    const hasDateParams = searchParams.has("start") || searchParams.has("end");
    const linkedDates = hasDateParams ? financeDateRangeSchema.safeParse({ start: searchParams.get("start"), end: searchParams.get("end") }) : null;
    const dates = selectedDates ?? (linkedDates?.success ? linkedDates.data : getWorkspaceCycle(workspace.cycleStartDate ?? 1));
    const rule = getBudgetRule(workspace);
    const quickAddRequested = searchParams.get("action") === "add";
    const canAdd = canWorkspace(workspace, kind, "add");
    const canEdit = canWorkspace(workspace, kind, "edit");
    const canDelete = canWorkspace(workspace, kind, "delete");
    const isEntryFormOpen = (editingEntry ? canEdit : canAdd) && (isFormOpen || (quickAddRequested && closedQuickAddKey !== locationKey && (isIncome || !!rule)));
    const groups = budgetGroups.filter((group) => rule?.data[group] !== undefined);
    const entryGroups = getFinanceGroups(kind, groups);
    const filteredEntries = entries.filter((entry) => entry.date >= dates.start && entry.date <= dates.end);
    const incomes = filteredEntries.filter((entry) => entry.kind === "income");
    const expenses = filteredEntries.filter((entry) => entry.kind === "expense");
    const savings = filteredEntries.filter((entry) => entry.kind === "savings");
    const allocations = filteredEntries.filter((entry) => entry.kind !== "income");
    const incomeTotal = sumEntryAmounts(incomes);
    const expenseTotal = sumEntryAmounts(expenses);
    const savingsTotal = sumEntryAmounts(savings);
    const configuredTargets = getConfiguredBudgetTargets(workspace);
    const savingsBudget = configuredTargets.savings;
    const expenseBudget = sumEntryAmounts(getFinanceGroups("expense", groups).map((group) => ({ amount: configuredTargets[group] })));
    const budgetRemaining = Math.round(((isSavings ? savingsBudget : expenseBudget) - (isSavings ? savingsTotal : expenseTotal)) * 100) / 100;
    const incomeGap = Math.round((incomeTarget - incomeTotal) * 100) / 100;
    const searchTerm = search.trim().toLocaleLowerCase();
    const ledgerKindEntries = entries.filter(entry => entry.date >= dates.start && entry.date <= dates.end && entry.kind === kind);
    const visibleEntries = ledgerKindEntries.filter((entry) =>
        (kind !== "expense" || groupFilter === "all" || entry.budgetGroup === groupFilter)
        && [entry.name, entry.notes, isIncome ? "" : budgetGroupLabels[entry.budgetGroup], entry.recurringStatus ? recurringPaymentLabels(kind)[entry.recurringStatus] : ""]
            .some((value) => value.toLocaleLowerCase().includes(searchTerm))
    ).sort((a, b) => b.date.localeCompare(a.date));
    const kindEntries = filteredEntries.filter((entry) => entry.kind === kind);
    const unallocatedEntries = kindEntries.filter((entry) => !entryGroups.includes(entry.budgetGroup));
    const today = localDate(new Date());
    const initialValues: FinanceEntryValues = editingEntry
        ? { name: editingEntry.name, amount: String(editingEntry.amount), date: editingEntry.date, budgetGroup: editingEntry.budgetGroup, notes: editingEntry.notes }
        : { name: "", amount: "", date: today >= dates.start && today <= dates.end ? today : dates.start, budgetGroup: isSavings ? "savings" : entryGroups[0] ?? "needs", notes: "" };

    const changeFormOpen = (open: boolean) => {
        setIsFormOpen(open);
        if (!open) {
            setEditingEntry(null);
            if (quickAddRequested) {
                setClosedQuickAddKey(locationKey);
                setSearchParams((current) => {
                    const next = new URLSearchParams(current);
                    next.delete("action");
                    return next;
                }, { replace: true });
            }
        }
    };

    const saveEntry = async (values: FinanceEntryValues) => {
        if (isPending) return;
        if (!isIncome && !entryGroups.includes(values.budgetGroup)) {
            toast.warning("Choose a budget group included in the workspace rule.");
            return;
        }
        try {
            await persistEntry({
                ...values,
                id: editingEntry?.id,
                kind,
                amount: Number(values.amount),
            });
            changeFormOpen(false);
            toast.success(values.date < dates.start || values.date > dates.end
                ? "Saved. Change the selected dates to view this record."
                : `${recordTitle} ${editingEntry ? "updated" : "added"}.`);
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    };

    const deleteEntry = async () => {
        if (!entryToDelete || isPending) return;
        try {
            await removeEntry(entryToDelete.id);
            setEntryToDelete(null);
            toast.success("Record deleted.");
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    };

    if (error || recurringError) return <p role="alert">{extractApiErrorMessage(error || recurringError)}</p>;
    if (isLoading || recurringLoading) return <AppPageSkeleton variant="finance" />;

    return (
        <div className="app-page">
            <PageHeader title={title} eyebrow={isIncome ? "Cash flow" : isSavings ? "Financial goals" : "Spending"}
                description={<>{workspace.name} &middot; {isIncome ? "Track earnings toward your monthly target." : isSavings ? "Build your Financial Goals with savings and investments." : "Know where your money goes, within your budget rule."}</>}
                actions={canAdd && <Button variant="primary" isDisabled={isPending || (!isIncome && !rule)} onPress={() => { setEditingEntry(null); setIsFormOpen(true); }}>
                    <Plus size={16} aria-hidden="true" />
                    Add {entryLabel}
                </Button>} />
            {!selectedDates && linkedDates && !linkedDates.success && <p role="alert" className="text-sm text-danger">The linked date range is invalid. Showing the current workspace cycle until you select dates.</p>}
            <div className="app-toolbar p-3 sm:px-4">
                <RecordDateFilter value={dates} cycleStartDay={workspace.cycleStartDate ?? 1} onChange={setSelectedDates} />
                <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">Includes both dates. Paid and partially paid recurring actuals count immediately; allotted maximums remain plans and budget targets stay monthly.</p>
            </div>
            <div className="finance-summary grid grid-cols-2 gap-3 sm:grid-cols-3">
                <SummaryCard label={isIncome ? "Income received" : isSavings ? "Savings contributed" : "Expenses recorded"} value={money(isIncome ? incomeTotal : isSavings ? savingsTotal : expenseTotal)} detail={`${kindEntries.length} ${kindEntries.length === 1 ? "actual record" : "actual records"} including paid and partial recurring actuals for selected dates`} color={isIncome || isSavings ? "text-emerald-700 dark:text-emerald-300" : "text-gray-900 dark:text-gray-100"} />
                <SummaryCard label={isIncome ? "Monthly income target" : isSavings ? "Monthly Financial Goals budget" : "Monthly expense budget"} value={money(isIncome ? incomeTarget : isSavings ? savingsBudget : expenseBudget)} detail={isIncome ? "From workspace settings, not recorded income" : "Your saved target from workspace settings"} color="text-gray-900 dark:text-gray-100" />
                <SummaryCard
                    label={isIncome ? incomeGap < 0 ? "Above target" : "Remaining to target" : budgetRemaining < 0 ? isSavings ? "Over Financial Goals budget" : "Over expense budget" : "Budget remaining"}
                    value={money(isIncome ? Math.abs(incomeGap) : Math.abs(budgetRemaining))}
                    detail={isIncome ? "Income does not change the target-based budget" : isSavings ? "Savings contributions only, counted once" : "Expenses only; savings are tracked separately"}
                    color={!isIncome && budgetRemaining < 0 ? "text-danger" : "text-slate-700 dark:text-slate-200"}
                />
            </div>
            <section aria-label="Workspace budget allocation" className="app-panel order-1 sm:order-none">
                <div className="app-panel-header">
                    <div>
                        <p className="app-eyebrow">Plan vs. actual</p>
                        <h2 className="app-panel-title">{isIncome ? "Your income plan" : "Budget by group"}</h2>
                        <p className="app-panel-description">
                            Rule {workspace.budgetRule ?? "50-30-20"} &middot; Saved workspace targets; rule guides shown for comparison
                        </p>
                    </div>
                    {canWorkspace(workspace, "workspace") && <Link to="/app/workspaces" className="button button--sm button--tertiary">Workspace settings<ArrowUpRight size={14} aria-hidden="true" /></Link>}
                </div>
                {!rule && <p role="alert" className="text-danger">This workspace has an unsupported budget rule. Choose a valid rule in workspace settings before adding expenses or savings.</p>}
                {isSavings && <p className="mb-3 text-sm text-gray-600 dark:text-gray-400">Savings and investments use the Financial Goals budget. Contributions are counted once and are not recorded as expenses.</p>}
                {incomeTarget <= 0 && <p role="status" className="mb-3 text-sm text-amber-800 dark:text-amber-200">Set a positive monthly income target in workspace settings to plan your budget.</p>}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {entryGroups.map((group) => {
                        if (!rule) return null;
                        const { Icon, color, bar } = groupStyles[group];
                        const percent = rule.data[group];
                        const ruleGuide = budgetAmount(incomeTarget, percent);
                        const planned = configuredTargets[group];
                        const used = sumEntryAmounts((isIncome ? allocations : kindEntries).filter((entry) => entry.budgetGroup === group));
                        const remaining = Math.round((planned - used) * 100) / 100;
                        const overBudget = remaining < 0;
                        return (
                            <div key={group} className="min-w-0 rounded-xl border border-gray-200 bg-gray-50/40 p-4 dark:border-gray-800 dark:bg-gray-950/30">
                                <div className="mb-2 flex flex-wrap items-center gap-2">
                                    <span className={`rounded-md p-1.5 ${color}`}><Icon size={16} aria-hidden="true" /></span>
                                    <h3 className="m-0 text-sm font-medium">{budgetGroupLabels[group]}</h3>
                                    <Chip className={color}>{percent}% rule</Chip>
                                </div>
                                <p className="break-words text-xl font-semibold tabular-nums tracking-tight">{money(planned)}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Saved workspace target</p>
                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Rule guide: {money(ruleGuide)}</p>
                                {!isIncome && (
                                    <>
                                        <div role="meter" aria-label={`${budgetGroupLabels[group]} budget used`} aria-valuenow={planned > 0 ? Math.min(100, Math.round(used / planned * 100)) : used > 0 ? 100 : 0} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${money(used)} of ${money(planned)}${overBudget ? ", over budget" : ""}`} className="my-3 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                            <div className={`h-full rounded-full ${overBudget ? "bg-red-600" : bar}`} style={{ width: `${planned > 0 ? Math.min(100, used / planned * 100) : used > 0 ? 100 : 0}%` }} />
                                        </div>
                                        <p className="break-words text-xs text-gray-600 dark:text-gray-400">{money(used)} allocated / spent</p>
                                        <p role={overBudget ? "status" : undefined} className={`mt-1 break-words text-xs font-medium ${overBudget ? "text-danger" : "text-gray-600 dark:text-gray-400"}`}>
                                            {money(Math.abs(remaining))} {overBudget ? "over budget" : "remaining"}
                                        </p>
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
                {!isIncome && unallocatedEntries.length > 0 && (
                    <p role="alert" className="mt-3 text-sm text-amber-800 dark:text-amber-200">
                        {money(sumEntryAmounts(unallocatedEntries))} belongs to groups no longer in this rule. These records still count toward this page's totals; update the records or workspace rule.
                    </p>
                )}
            </section>
            {canWorkspace(workspace, "recurring") && <RecurringFinance allotments={allotments} kind={kind} dates={dates} currency={currency} />}
            <section aria-label={`${recordTitle} records`} className="app-panel flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><p className="app-eyebrow">Workspace ledger</p><h2 className="app-panel-title">{recordTitle} records <span className="ml-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">{visibleEntries.length}</span></h2></div>
                    <TextField value={search} onChange={setSearch} className="w-full sm:max-w-xs">
                        <Label className="sr-only">Search {title.toLowerCase()}</Label>
                        <Input type="search" placeholder={isIncome ? "Search source or notes" : isSavings ? "Search contributions or notes" : "Search expense, notes, or group"} />
                    </TextField>
                </div>
                {kind === "expense" && (
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by budget group">
                        {(["all", ...getFinanceGroups("expense", budgetGroups)] as const).filter((group) => group === "all" || entryGroups.includes(group) || expenses.some((entry) => entry.budgetGroup === group)).map((group) => (
                            <Button key={group} size="sm" variant={groupFilter === group ? "primary" : "secondary"} aria-pressed={groupFilter === group} onPress={() => setGroupFilter(group)}>
                                {group === "all" ? "All groups" : budgetGroupLabels[group]}
                            </Button>
                        ))}
                    </div>
                )}
                {visibleEntries.length === 0 ? (
                    <div className="app-empty">
                        {ledgerKindEntries.length > 0 ? <Search size={24} aria-hidden="true" /> : <Wallet size={24} aria-hidden="true" />}
                        <h3 className="app-panel-title">{ledgerKindEntries.length > 0 ? "No matching records" : `No saved ${title.toLowerCase()} records for selected dates`}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{ledgerKindEntries.length > 0 ? "Try another search or budget group." : "Add a saved record or save a paid/partial recurring status. Unpaid allotments are shown separately as plans."}</p>
                        {ledgerKindEntries.length > 0 && <Button variant="secondary" onPress={() => { setSearch(""); setGroupFilter("all"); }}>Clear filters</Button>}
                    </div>
                ) : (
                    <ul>
                        {visibleEntries.map((entry) => (
                            <li key={entry.id} className="app-list-row flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 items-start gap-3">
                                    <span className={`shrink-0 rounded-md p-2 ${isIncome ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200" : groupStyles[entry.budgetGroup].color}`}><EntryIcon size={18} aria-hidden="true" /></span>
                                    <div className="min-w-0">
                                        <h3 className="m-0 break-words text-sm font-semibold">{entry.name}</h3>
                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                                            <time dateTime={entry.date}>{displayFinanceDate(entry.date)}</time>
                                            {!isIncome && <Chip className={groupStyles[entry.budgetGroup].color}>{budgetGroupLabels[entry.budgetGroup]}</Chip>}
                                            {entry.recurringTemplateId && <Chip>Recurring</Chip>}
                                            {entry.recurringStatus && <Chip>{recurringPaymentLabels(kind)[entry.recurringStatus]}</Chip>}
                                        </div>
                                        {entry.notes && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-600 dark:text-gray-400">{entry.notes}</p>}
                                        {entry.recurringAllottedAmount !== undefined && <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Allotted maximum: {money(entry.recurringAllottedAmount)} &middot; Remaining: {money(Math.max(0, Math.round((entry.recurringAllottedAmount - entry.amount) * 100) / 100))}</p>}
                                        {entry.isRecurringAllotment && <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Recurring actual included in totals. Status changes require Recurring Edit access.</p>}
                                    </div>
                                </div>
                                <div className="finance-record-amounts flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                                    <p className={`break-words text-base font-semibold tabular-nums ${isIncome ? "text-emerald-700 dark:text-emerald-300" : ""}`}>{money(entry.amount)}</p>
                                    <div className="flex gap-1">
                                        {canEdit && !entry.isRecurringAllotment && <Button variant="tertiary" size="sm" isDisabled={isPending} isIconOnly aria-label={`Edit ${entry.name}`} onPress={() => { setEditingEntry(entry); setIsFormOpen(true); }}><Pencil size={16} aria-hidden="true" /></Button>}
                                        {canDelete && !entry.isRecurringAllotment && <Button variant="danger-soft" size="sm" isIconOnly aria-label={`Delete ${entry.name}`} onPress={() => setEntryToDelete(entry)}><Trash2 size={16} aria-hidden="true" /></Button>}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
            <p role="note" className="order-2 px-1 text-[11px] text-gray-500 dark:text-gray-400 sm:order-none">Records are saved to this workspace and remain available after reloading.</p>
            <Modal isOpen={isEntryFormOpen} onOpenChange={changeFormOpen}>
                <Modal.Backdrop>
                    <Modal.Container size="lg">
                        <Modal.Dialog>
                            <Modal.Header className="pr-16"><Modal.Heading>{editingEntry ? "Edit" : "Add"} {entryLabel}</Modal.Heading><Modal.CloseTrigger aria-label="Close record form" /></Modal.Header>
                            <Modal.Body>
                                <FinanceEntryForm key={`${editingEntry?.id ?? "new"}-${isEntryFormOpen}`} kind={kind} initialValues={initialValues} groups={groups} currency={currency} isEditing={!!editingEntry} onSave={saveEntry} onCancel={() => changeFormOpen(false)} />
                            </Modal.Body>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
            <Modal isOpen={canDelete && !!entryToDelete} onOpenChange={(open) => { if (!open) setEntryToDelete(null); }}>
                <Modal.Backdrop>
                    <Modal.Container size="sm">
                        <Modal.Dialog role="alertdialog">
                            <Modal.Header><Modal.Heading>Delete {entryLabel}?</Modal.Heading></Modal.Header>
                            <Modal.Body>
                                <p>Delete "{entryToDelete?.name}" from this workspace? This cannot be undone.</p>
                                {entryToDelete?.recurringTemplateId && <p className="mt-2 text-sm">Deleting this API record does not remove its recurring allotment or actual amount.</p>}
                            </Modal.Body>
                            <Modal.Footer>
                                <Button variant="secondary" autoFocus onPress={() => setEntryToDelete(null)}>Cancel</Button>
                                <Button variant="danger" isDisabled={isPending} onPress={deleteEntry}>Confirm delete</Button>
                            </Modal.Footer>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
        </div>
    );
}

export function Income() {
    return <FinancePage kind="income" />;
}

export function Expenses() {
    return <FinancePage kind="expense" />;
}

export function Savings() {
    return <FinancePage kind="savings" />;
}
