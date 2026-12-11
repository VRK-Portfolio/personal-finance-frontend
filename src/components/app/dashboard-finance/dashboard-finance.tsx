import { Button, Chip, Modal, toast } from "@heroui/react";
import { ArrowDownLeft, ArrowUpRight, Check, ChevronDown, ChevronRight, Clock3, Info, Plus, Repeat2, Settings2, Target, Wallet, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { budgetGroupLabels, budgetGroups } from "../../../@types/budget-group.type";
import type { WorkspaceType } from "../../../@types/workspace.type";
import { useFinanceEntries, useFinanceMutations, useRecurringPreview } from "../../../hooks/finance-preview.hook";
import { useGetSelectedWorkspace, useWorkspace } from "../../../hooks/workspace.hook";
import { budgetAmount, displayFinanceDate, financeKindLabels, financeModulePath, getFinanceGroups, getPendingRecurring, getWorkspaceCycle, localDate, sumEntryAmounts } from "../../../libs/finance-preview";
import type { FinanceDateRange, FinanceEntryValues, FinanceKind } from "../../../libs/finance-preview";
import { getAnnualFinance, getExpenseBreakdown } from "../../../libs/dashboard-summary";
import { extractApiErrorMessage } from "../../../libs/api";
import { getBudgetRule, getConfiguredBudgetTargets } from "../../../pages/app/workspace/budget-rule";
import { WorkspaceCycle } from "../../workspace-cycle/workspace-cycle";
import { RecordDateFilter } from "../../record-date-filter/record-date-filter";
import { AnnualFinanceChart, ExpenseBudgetGroupChart } from "./dashboard-charts";
import { canWorkspace } from "../../../libs/workspace-access";
import { FinanceEntryForm } from "../../finance-entry-form/finance-entry-form";
import "./dashboard-finance.css";

export function DashboardFinance() {
    const { workspaceData, workspaceError, workspaceIsLoading } = useWorkspace();
    const { selectedWorkspace } = useGetSelectedWorkspace();
    const workspace = workspaceData?.find((item) => item.id === selectedWorkspace) ?? workspaceData?.[0];
    if (workspaceError) return <p role="alert">{extractApiErrorMessage(workspaceError)}</p>;
    if (workspaceIsLoading) return <p role="status">Loading workspaces...</p>;
    if (!workspace) return <p role="alert">Select a workspace to view the dashboard.</p>;
    return <WorkspaceDashboard key={workspace.id} workspace={workspace} />;
}

function WorkspaceDashboard({ workspace }: { workspace: WorkspaceType }) {
    const canViewRecurring = canWorkspace(workspace, "recurring");
    const canViewAllFinance = (["income", "expense", "savings"] as const).every((kind) => canWorkspace(workspace, kind));
    const { entries, isLoading: entriesLoading, error: entriesError } = useFinanceEntries(workspace.id);
    const { saveEntry, isPending: isEntryPending } = useFinanceMutations(workspace.id);
    const { recurring, generateCycle, isPending, isLoading: recurringLoading, error: recurringError } = useRecurringPreview(workspace.id, canViewRecurring);
    const [selectedDates, setSelectedDates] = useState<FinanceDateRange | null>(null);
    const [recurringDate, setRecurringDate] = useState<string | null>(null);
    const [isRecurringOpen, setIsRecurringOpen] = useState(false);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [entryKind, setEntryKind] = useState<FinanceKind | null>(null);
    const dates = selectedDates ?? getWorkspaceCycle(workspace.cycleStartDate ?? 1);
    const today = localDate(new Date());
    const cycle = getWorkspaceCycle(workspace.cycleStartDate ?? 1, 0, recurringDate ? new Date(`${recurringDate}T12:00:00`) : new Date());
    const [chartYear, setChartYear] = useState(() => Number(cycle.start.slice(0, 4)));
    const rule = getBudgetRule(workspace);
    const groups = budgetGroups.filter((group) => rule?.data[group] !== undefined);
    const visibleGroups = groups.filter((group) => canWorkspace(workspace, group === "savings" ? "savings" : "expense"));
    const currency = workspace.currency ?? "INR";
    const money = (amount: number) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
    const filteredEntries = entries.filter((entry) => entry.date >= dates.start && entry.date <= dates.end);
    const recurringEntries = entries.filter((entry) => entry.date >= cycle.start && entry.date <= cycle.end);
    const income = sumEntryAmounts(filteredEntries.filter((entry) => entry.kind === "income"));
    const expenses = sumEntryAmounts(filteredEntries.filter((entry) => entry.kind === "expense"));
    const savings = sumEntryAmounts(filteredEntries.filter((entry) => entry.kind === "savings"));
    const allocated = sumEntryAmounts(filteredEntries.filter((entry) => entry.kind !== "income"));
    const remaining = Math.round(((workspace.incomePerMonth ?? 0) - allocated) * 100) / 100;
    const recordedBalance = Math.round((income - allocated) * 100) / 100;
    const recentEntries = filteredEntries.filter((entry) => canWorkspace(workspace, entry.kind))
        .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    const configuredTargets = getConfiguredBudgetTargets(workspace);
    const plannedSurplus = rule ? (Math.round((workspace.incomePerMonth ?? 0) * 100)
        - groups.reduce((sum, group) => sum + Math.round(configuredTargets[group] * 100), 0)) / 100 : null;
    const expenseTarget = sumEntryAmounts(groups.filter((group) => group !== "savings").map((group) => ({ amount: configuredTargets[group] })));
    const annualData = getAnnualFinance(entries, workspace.cycleStartDate ?? 1, chartYear);
    const budgetGroupData = getExpenseBreakdown(filteredEntries).filter((item) => groups.includes(item.group) || item.amount > 0);
    const pending = getPendingRecurring(recurring, entries, cycle.start);
    const canGenerate = canWorkspace(workspace, "recurring", "add") && pending.every((template) => canWorkspace(workspace, template.kind, "add"));
    const invalid = pending.filter((template) => template.kind !== "income" && !getFinanceGroups(template.kind, groups).includes(template.budgetGroup));
    const activeCount = recurring.templates.filter((template) => template.isActive).length;
    const pausedCount = recurring.templates.length - activeCount;
    const appliedCount = activeCount - pending.length;
    const recurringTotals = (["income", "expense", "savings"] as const).map((kind) => ({
        kind,
        label: financeKindLabels[kind],
        amount: sumEntryAmounts(pending.filter((template) => template.kind === kind)),
    }));
    const metrics = [
        { kind: "income" as const, label: "Income received", amount: income, target: workspace.incomePerMonth ?? 0, targetLabel: "Monthly income target", Icon: ArrowDownLeft, color: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300", accent: "border-t-blue-500!", isExpense: false },
        { kind: "expense" as const, label: "Expenses recorded", amount: expenses, target: expenseTarget, targetLabel: `Needs + Wants${groups.includes("debt") ? " + Debt" : ""} targets`, Icon: ArrowUpRight, color: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300", accent: "border-t-orange-500!", isExpense: true },
        { kind: "savings" as const, label: "Savings contributed", amount: savings, target: configuredTargets.savings, targetLabel: "Configured contribution target", Icon: Target, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300", accent: "border-t-emerald-500!", isExpense: false },
    ];

    const addEntry = async (values: FinanceEntryValues) => {
        if (!entryKind || isEntryPending) return;
        if (!canWorkspace(workspace, entryKind, "add")) {
            toast.warning("You do not have Add access to this module.");
            return;
        }
        if (entryKind !== "income" && !getFinanceGroups(entryKind, groups).includes(values.budgetGroup)) {
            toast.warning("Choose a budget group included in the workspace rule.");
            return;
        }
        try {
            await saveEntry({ ...values, kind: entryKind, amount: Number(values.amount) });
            setEntryKind(null);
            toast.success(values.date < dates.start || values.date > dates.end
                ? "Saved. Change the selected dates to view this record."
                : `${financeKindLabels[entryKind]} added.`);
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    };

    if (entriesError || recurringError) return <p role="alert">{extractApiErrorMessage(entriesError || recurringError)}</p>;
    if (entriesLoading || recurringLoading) return <p role="status">Loading dashboard...</p>;

    return (
        <div className="mx-auto flex w-full max-w-[1600px] min-w-0 flex-col gap-4 sm:gap-6">
            <header className="dashboard-page-header flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                    <p className="dashboard-eyebrow mb-1 hidden sm:block">Workspace overview</p>
                    <h1 className="m-0 text-2xl font-semibold tracking-tight sm:text-3xl"><span className="sm:hidden">Overview</span><span className="hidden sm:inline">Your financial overview</span></h1>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-300 sm:text-sm">
                        <span className="hidden min-w-0 break-words sm:inline">{workspace.name}</span>
                        <Chip>{workspace.budgetRule === "custom" ? "Custom budget" : `${workspace.budgetRule ?? "50-30-20"} budget`}</Chip>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    {canViewRecurring && <Button variant="secondary" className="dashboard-recurring-trigger" aria-haspopup="dialog" onPress={() => setIsRecurringOpen(true)}>
                        <Repeat2 size={18} aria-hidden="true" /><span className="sr-only sm:not-sr-only">Recurring contributions</span>
                        {pending.length > 0 && <span className="dashboard-recurring-count rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-800 dark:bg-blue-900 dark:text-blue-200">{pending.length}<span className="sr-only"> pending</span></span>}
                    </Button>}
                    {canWorkspace(workspace, "workspace") && <Link to="/app/workspaces" className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-xl text-sm font-medium text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500 dark:text-blue-300 sm:min-h-0 sm:min-w-0"><span className="sr-only sm:not-sr-only">Workspace settings</span><Settings2 size={20} className="sm:hidden" aria-hidden="true" /><ChevronRight size={16} className="hidden sm:block" aria-hidden="true" /></Link>}
                </div>
            </header>
            <Modal isOpen={isRecurringOpen && canViewRecurring} onOpenChange={setIsRecurringOpen}>
                <Modal.Backdrop>
                    <Modal.Container size="lg">
                        <Modal.Dialog className="recurring-modal">
                            <Modal.Header>
                                <div className="flex items-start gap-3">
                                    <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Repeat2 size={22} aria-hidden="true" /></span>
                                    <div className="min-w-0 flex-1">
                                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-300">Monthly planning</p>
                                        <Modal.Heading className="text-lg font-semibold tracking-tight">Recurring contributions</Modal.Heading>
                                        <p className="mt-1 break-words text-xs text-gray-500 dark:text-gray-400">{workspace.name}</p>
                                    </div>
                                    <Button variant="tertiary" size="sm" isIconOnly aria-label="Close recurring contributions" onPress={() => setIsRecurringOpen(false)}><X size={18} aria-hidden="true" /></Button>
                                </div>
                            </Modal.Header>
                            <Modal.Body>
                                <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
                                    <WorkspaceCycle cycle={cycle} startDay={workspace.cycleStartDate ?? 1} onChange={({ start }) => setRecurringDate(start)} />
                                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Full workspace cycle, independent of dashboard record dates.</p>
                                </div>
                                <section aria-label="Pending recurring totals">
                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Ready for this cycle</h3>
                                        <Chip className={pending.length > 0 ? "bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200" : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"}>{activeCount === 0 ? "No active templates" : pending.length > 0 ? `${pending.length} pending` : "Up to date"}</Chip>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-3">
                                        {recurringTotals.map((item, index) => {
                                            const metric = metrics[index];
                                            return <div key={item.kind} className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-800 sm:block">
                                                <span className={`inline-flex shrink-0 rounded-lg p-1.5 ${metric.color}`}><metric.Icon size={15} aria-hidden="true" /></span>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 sm:mt-2">{item.label}</p>
                                                <p className="ml-auto min-w-0 break-words text-right text-base font-semibold tabular-nums text-gray-900 dark:text-gray-100 sm:ml-0 sm:mt-1 sm:text-left">{money(item.amount)}</p>
                                            </div>;
                                        })}
                                    </div>
                                    <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                        <span className="inline-flex items-center gap-1"><Check size={13} aria-hidden="true" />{appliedCount} applied</span>
                                        <span>{pausedCount} paused</span>
                                    </p>
                                </section>
                                {pending.length > 0 ? <section aria-label="Pending recurring items">
                                    <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-gray-100">Entries to generate</h3>
                                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {pending.map((template) => {
                                            const metric = metrics[template.kind === "income" ? 0 : template.kind === "expense" ? 1 : 2];
                                            return <li key={template.id} className="flex items-center gap-3 py-3">
                                                <span className={`shrink-0 rounded-lg p-2 ${metric.color}`}><metric.Icon size={16} aria-hidden="true" /></span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="break-words text-sm font-medium text-gray-900 dark:text-gray-100">{template.name}</p>
                                                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{financeKindLabels[template.kind]}{template.kind !== "income" ? ` / ${budgetGroupLabels[template.budgetGroup]}` : ""}</p>
                                                </div>
                                                <span className="max-w-[45%] break-words text-right text-sm font-semibold tabular-nums text-gray-900 dark:text-gray-100">{money(template.amount)}</span>
                                            </li>;
                                        })}
                                    </ul>
                                </section> : <div className="rounded-xl border border-dashed border-gray-200 px-4 py-6 text-center dark:border-gray-700">
                                    {activeCount === 0 ? <Repeat2 size={24} className="mx-auto text-gray-400" aria-hidden="true" /> : <Check size={24} className="mx-auto text-emerald-600 dark:text-emerald-400" aria-hidden="true" />}
                                    <p role="status" className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">{activeCount === 0 ? "Build your monthly routine" : "You're all set for this cycle"}</p>
                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{activeCount === 0 ? "Create or resume templates for salary, groceries, EMI, or SIP." : "All active recurring items have already been applied."}</p>
                                </div>}
                                {invalid.length > 0 && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">Update or pause items outside the current budget rule before generating: {invalid.map((template) => template.name).join(", ")}.</p>}
                                <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-xs leading-relaxed text-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
                                    <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                                    <p>Creates only missing entries dated {displayFinanceDate(cycle.start)}. These are records, not automatic payments. Previously generated items won't be duplicated, even if edited or deleted.</p>
                                </div>
                                {!canGenerate && <p role="note" className="text-xs text-gray-500 dark:text-gray-400">Generation requires Recurring Add access and Add access to every pending item's destination module.</p>}
                            </Modal.Body>
                            <Modal.Footer>
                                <Link to="/app/recurring" className="button button--md button--tertiary min-[480px]:col-span-2 sm:mr-auto">Manage templates<ArrowUpRight size={15} aria-hidden="true" /></Link>
                                <Button variant="secondary" onPress={() => setIsRecurringOpen(false)}>Close</Button>
                                <Button variant="primary" aria-label="Generate recurring entries" isDisabled={!canGenerate || isPending || pending.length === 0 || invalid.length > 0} onPress={() => setIsConfirmOpen(true)}>
                                    Generate entries<ChevronRight size={16} aria-hidden="true" />
                                </Button>
                            </Modal.Footer>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
            {!canViewAllFinance && <p role="note" className="rounded-lg border border-blue-200 p-3 text-sm dark:border-blue-800">This dashboard shows only modules you can view. Combined balances and the yearly comparison are unavailable without View access to Income, Expenses, and Savings.</p>}
            <div className="rounded-xl border border-gray-200/80 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
                <RecordDateFilter value={dates} cycleStartDay={workspace.cycleStartDate ?? 1} onChange={setSelectedDates} />
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Your overview follows these dates. Budget targets are monthly references, not prorated.</p>
            </div>
            {canViewAllFinance && <section aria-label="Cash flow overview" className="dashboard-hero">
                <div className="grid gap-4 sm:gap-7 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
                    <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-medium text-blue-100"><Wallet size={17} aria-hidden="true" />Recorded balance</p>
                        <p className={`mt-3 break-words text-4xl font-semibold tracking-tight sm:text-5xl ${recordedBalance < 0 ? "text-rose-300" : "text-white"}`}>{money(recordedBalance)}</p>
                        <p className="mt-3 max-w-md text-xs leading-relaxed text-blue-100 sm:text-sm"><span className="sm:hidden">Income minus expenses and savings. Not a bank balance.</span><span className="hidden sm:inline">What remains from recorded income after expenses and savings for the selected dates. Not a bank account balance.</span></p>
                        <div className="dashboard-quick-add mt-4 sm:mt-5">
                            {metrics.filter((metric) => canWorkspace(workspace, metric.kind, "add")).map((metric) => <Button key={metric.kind} variant="outline" size="sm" aria-label={`Add ${financeKindLabels[metric.kind].toLowerCase()}`} aria-haspopup="dialog" isDisabled={isEntryPending || (metric.kind !== "income" && !rule)} onPress={() => setEntryKind(metric.kind)}><Plus size={16} aria-hidden="true" /><span className="capitalize sm:normal-case"><span className="hidden sm:inline">Add </span>{financeKindLabels[metric.kind].toLowerCase()}</span></Button>)}
                        </div>
                    </div>
                    <div className="min-w-0 border-t border-white/15 pt-4 sm:rounded-2xl sm:border sm:bg-white/5 sm:p-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">Money movement</p>
                        <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                            <span className="bg-orange-400" style={{ width: `${Math.max(income, allocated) > 0 ? expenses / Math.max(income, allocated) * 100 : 0}%` }} />
                            <span className="bg-emerald-400" style={{ width: `${Math.max(income, allocated) > 0 ? savings / Math.max(income, allocated) * 100 : 0}%` }} />
                        </div>
                        <div className="mt-4 grid grid-cols-1 gap-1 min-[360px]:grid-cols-3 lg:block lg:space-y-1">
                            {metrics.map((metric) => <Link key={metric.kind} to={financeModulePath(metric.kind, dates)} className="flex min-w-0 flex-row items-center justify-between gap-1 rounded-lg px-1 py-2 text-xs hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white min-[360px]:flex-col min-[360px]:items-start sm:gap-2 lg:flex-row lg:items-center lg:px-2 lg:text-sm">
                                <span className="flex items-center gap-2 text-blue-100"><metric.Icon size={15} aria-hidden="true" />{financeKindLabels[metric.kind]}{metric.kind === "expense" ? "s" : ""}</span>
                                <span className="flex min-w-0 items-center gap-1 font-semibold sm:gap-2"><span className="break-words">{money(metric.amount)}</span><ChevronRight size={14} className="hidden shrink-0 text-blue-200 sm:block" aria-hidden="true" /></span>
                            </Link>)}
                        </div>
                        {recordedBalance < 0 && <p className="mt-2 text-xs text-rose-200">Expenses and savings exceed recorded income by {money(-recordedBalance)}.</p>}
                        {income === 0 && allocated === 0 && <p className="mt-2 text-xs text-blue-100">Add your first record to bring this overview to life.</p>}
                    </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3 text-[11px] text-blue-100 sm:mt-6 sm:pt-4 sm:text-xs">
                    <span>{remaining < 0 ? "Over monthly reference budget" : "Monthly reference budget remaining"}: <strong className={remaining < 0 ? "text-rose-200" : "text-white"}>{money(Math.abs(remaining))}</strong></span>
                    <span>Income target minus recorded expenses and savings</span>
                </div>
            </section>}
            <div className={`grid grid-cols-2 gap-3 ${canViewAllFinance ? "xl:grid-cols-4" : "sm:grid-cols-3"}`}>
                {metrics.filter((metric) => canWorkspace(workspace, metric.kind)).map((metric) => {
                    const difference = Math.round((metric.target - metric.amount) * 100) / 100;
                    const percent = metric.target > 0 ? metric.amount / metric.target * 100 : metric.amount > 0 ? 100 : 0;
                    const isOverExpense = metric.isExpense && difference < 0;
                    return (
                        <Link key={metric.kind} to={financeModulePath(metric.kind, dates)} aria-label={`View ${metric.label.toLowerCase()}`} className={`dashboard-metric ${metric.accent}`}>
                            <div className="flex items-center justify-between gap-2">
                                <span className={`rounded-lg p-2 ${metric.color}`}><metric.Icon size={18} aria-hidden="true" /></span>
                                <ArrowUpRight size={18} className="text-gray-400" aria-hidden="true" />
                            </div>
                            <h2 className="mb-0 mt-3 text-xs text-gray-500 dark:text-gray-400 sm:text-sm">{metric.label}</h2>
                            <p className="mt-1 break-words text-base font-semibold tabular-nums tracking-tight min-[360px]:text-lg sm:text-2xl">{money(metric.amount)}</p>
                            <p className="mt-2 break-words text-xs text-gray-500 dark:text-gray-400">{metric.targetLabel}: <span className="font-medium text-gray-700 dark:text-gray-200">{money(metric.target)}</span></p>
                            <div role="meter" aria-label={`${metric.label} target progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(percent))} aria-valuetext={`${money(metric.amount)} recorded; ${money(metric.target)} target${metric.target > 0 ? `; ${Math.round(percent)}%` : ""}`} className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                <div className={`h-full rounded-full ${isOverExpense ? "bg-red-500" : metric.isExpense ? "bg-orange-500" : metric.kind === "income" ? "bg-blue-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, percent)}%` }} />
                            </div>
                            <p className={`mt-2 break-words text-xs ${isOverExpense ? "text-danger" : "text-gray-500 dark:text-gray-400"}`}>
                                {difference < 0 ? `${money(-difference)} ${metric.isExpense ? "over target" : "above target"}` : `${money(difference)} ${metric.isExpense ? "left in target" : "to target"}`}
                            </p>
                        </Link>
                    );
                })}
                {canViewAllFinance && (
                    <section aria-label="Monthly planned surplus" className="dashboard-metric border-t-violet-500!">
                        {canWorkspace(workspace, "workspace") && <Link to="/app/workspaces" aria-label="View surplus in workspace budget settings" className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500" />}
                        <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex rounded-lg bg-violet-100 p-2 text-violet-700 dark:bg-violet-950 dark:text-violet-300"><Wallet size={18} aria-hidden="true" /></span>
                            {canWorkspace(workspace, "workspace") && <ArrowUpRight size={18} className="text-gray-400" aria-hidden="true" />}
                        </div>
                        <h2 className="mb-0 mt-3 text-xs text-gray-500 dark:text-gray-400 sm:text-sm">{plannedSurplus !== null && plannedSurplus < 0 ? "Monthly planned shortfall" : "Monthly planned surplus"}</h2>
                        {plannedSurplus === null
                            ? <p role="alert" className="mt-2 text-sm text-danger">Choose a valid workspace budget rule to calculate surplus.</p>
                            : <p className={`mt-1 break-words text-base font-semibold tracking-tight min-[360px]:text-lg sm:text-2xl ${plannedSurplus < 0 ? "text-danger" : "text-slate-800 dark:text-slate-100"}`}>{money(Math.abs(plannedSurplus))}</p>}
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Income target minus saved budget targets{groups.includes("debt") ? ", including Debt" : ""}.</p>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Unallocated plan amount, not recorded cash. Independent of selected dates.</p>
                    </section>
                )}
            </div>
            {canWorkspace(workspace, "expense") && <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
                <div>
                    <p className="dashboard-eyebrow">Financial insights</p>
                    <h2 className="mt-1 text-lg font-semibold tracking-tight">Understand your money</h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Actual records, not projections</p>
            </div>}
            <div className={`grid min-w-0 items-stretch gap-5 ${canViewAllFinance ? "xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]" : ""}`}>
                {canViewAllFinance && <AnnualFinanceChart data={annualData} year={chartYear} currency={currency} onYearChange={setChartYear} />}
                {canWorkspace(workspace, "expense") && <ExpenseBudgetGroupChart data={budgetGroupData} currency={currency} dates={dates} />}
            </div>
            <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                <section aria-label="Workspace budget plan" className="dashboard-panel">
                    <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            <p className="dashboard-eyebrow mb-1">Plan vs. actual</p>
                            <h2 className="dashboard-panel-heading">Budget allocation</h2>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Selected records against saved monthly targets.</p>
                        </div>
                        {canWorkspace(workspace, "workspace") && <Link to="/app/workspaces" aria-label="View workspace budget plan" className="button button--sm button--tertiary button--icon-only shrink-0"><ArrowUpRight size={14} aria-hidden="true" /></Link>}
                    </header>
                    {!rule && <p role="alert" className="mt-3 text-sm text-danger">Unsupported budget rule. Update workspace settings to see your plan.</p>}
                    {rule && visibleGroups.length === 0 && <p role="note" className="py-6 text-sm text-gray-500 dark:text-gray-400">You don't have View access to expense or savings budgets.</p>}
                    {visibleGroups.length > 0 && <div aria-hidden="true" className="flex justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:bg-gray-800/60 dark:text-gray-400"><span>Budget group</span><span>Recorded / target</span></div>}
                    <ul className="mb-5">
                        {visibleGroups.map((group) => {
                            if (!rule) return null;
                            const target = configuredTargets[group];
                            const used = sumEntryAmounts(filteredEntries.filter((entry) => entry.kind !== "income" && entry.budgetGroup === group));
                            const remaining = Math.round((target - used) * 100) / 100;
                            const overBudget = remaining < 0;
                            const progress = target > 0 ? Math.min(100, used / target * 100) : used > 0 ? 100 : 0;
                            return (
                                <li key={group} className="dashboard-data-row">
                                    <Link to={financeModulePath(group === "savings" ? "savings" : "expense", dates)} className="dashboard-link block rounded-lg px-3 py-4" aria-label={`View ${budgetGroupLabels[group]} records`}>
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <span className="flex items-center gap-1 text-sm font-semibold">{budgetGroupLabels[group]}<ChevronRight size={13} className="shrink-0 text-gray-400" aria-hidden="true" /></span>
                                                <span className="mt-1 block text-[11px] text-gray-500 dark:text-gray-400">{rule.data[group]}% rule share</span>
                                            </div>
                                            <div className="min-w-0 text-right tabular-nums">
                                                <p className="break-words text-sm font-semibold"><span className="sr-only">Recorded </span>{money(used)}</p>
                                                <p className="mt-1 break-words text-[11px] text-gray-500 dark:text-gray-400">of {money(target)}<span className="sr-only"> saved target</span></p>
                                            </div>
                                        </div>
                                        <div role="meter" aria-label={`${budgetGroupLabels[group]} budget used`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} aria-valuetext={`${money(used)} recorded; ${money(target)} saved target${overBudget ? ", over budget" : ""}`} className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                            <div className={`h-full rounded-full ${overBudget ? "bg-red-500" : group === "savings" ? "bg-emerald-500" : "bg-blue-500"}`} style={{ width: `${progress}%` }} />
                                        </div>
                                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                            <span className="text-gray-500 dark:text-gray-400">{target > 0 ? `${Math.round(used / target * 100)}% of target` : "No target amount"}</span>
                                            <span role={overBudget ? "status" : undefined} className={`break-words font-medium ${overBudget ? "text-danger" : "text-gray-600 dark:text-gray-300"}`}>{money(Math.abs(remaining))} {overBudget ? "over budget" : "remaining"}</span>
                                        </div>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                    <details className="dashboard-panel-footer group text-xs text-gray-500 dark:text-gray-400">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-sm font-medium focus-visible:outline-2 focus-visible:outline-blue-500 [&::-webkit-details-marker]:hidden">Rule guide &amp; budget notes<ChevronDown size={14} className="transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
                        {rule && <ul className="mt-3 space-y-2">{visibleGroups.map((group) => <li key={group} className="flex flex-wrap justify-between gap-2"><span>{budgetGroupLabels[group]} &middot; {rule.data[group]}%</span><span className="tabular-nums">{money(budgetAmount(workspace.incomePerMonth ?? 0, rule.data[group]))}</span></li>)}</ul>}
                        <p className="mt-3 leading-relaxed">Progress uses your saved targets, not the rule guide. Targets are monthly references. Financial Goals counts only as Savings, never Expenses.</p>
                    </details>
                </section>
                <section aria-label="Recent activity" className="dashboard-panel">
                    <header className="mb-5 flex items-start justify-between gap-3">
                        <div>
                            <p className="dashboard-eyebrow mb-1">Workspace ledger</p>
                            <h2 className="dashboard-panel-heading">Recent activity</h2>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Latest five records in the selected dates.</p>
                        </div>
                        <span className="rounded-lg border border-gray-200 p-2 text-gray-400 dark:border-gray-700"><Clock3 size={18} aria-hidden="true" /></span>
                    </header>
                    {recentEntries.length === 0 ? <div className="mb-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 px-4 py-10 text-center dark:border-gray-700">
                        <Wallet size={28} className="mb-3 text-gray-400" aria-hidden="true" />
                        <h3 className="text-sm font-semibold">A fresh start for these dates</h3>
                        <p className="mt-2 max-w-64 text-xs leading-relaxed text-gray-500 dark:text-gray-400">No records yet. Open a module below to add or explore your income, expenses, and savings.</p>
                    </div> : <>
                        <div aria-hidden="true" className="flex justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:bg-gray-800/60 dark:text-gray-400"><span>Record details</span><span>Amount</span></div>
                        <ul className="mb-5">
                            {recentEntries.map((entry) => {
                                const metric = metrics[entry.kind === "income" ? 0 : entry.kind === "expense" ? 1 : 2];
                                return <li key={entry.id} className="dashboard-data-row">
                                    <Link to={financeModulePath(entry.kind, dates)} className="dashboard-link flex items-center gap-3 rounded-lg px-3 py-4" aria-label={`View ${entry.name} in ${financeKindLabels[entry.kind]}`}>
                                        <span className={`shrink-0 rounded-lg p-2 ${metric.color}`}><metric.Icon size={16} aria-hidden="true" /></span>
                                        <div className="min-w-0 flex-1">
                                            <p className="break-words text-sm font-medium">{entry.name}</p>
                                            <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{financeKindLabels[entry.kind]} &middot; <time dateTime={entry.date}>{displayFinanceDate(entry.date)}</time></p>
                                        </div>
                                        <span className={`min-w-0 max-w-[45%] break-words text-right text-sm font-semibold tabular-nums ${entry.kind === "income" ? "text-blue-700 dark:text-blue-300" : ""}`}>{entry.kind === "income" ? "+" : "-"}{money(entry.amount)}</span>
                                        <ChevronRight size={14} className="hidden shrink-0 text-gray-400 sm:block" aria-hidden="true" />
                                    </Link>
                                </li>;
                            })}
                        </ul>
                    </>}
                    <nav aria-label="Browse financial records" className="dashboard-panel-footer flex flex-wrap items-center gap-1">
                        {metrics.filter((metric) => canWorkspace(workspace, metric.kind)).map((metric) => <Link key={metric.kind} to={financeModulePath(metric.kind, dates)} aria-label={`View ${metric.kind === "expense" ? "expense" : metric.kind} records`} className="button button--sm button--tertiary">{financeKindLabels[metric.kind]}{metric.kind === "expense" ? "s" : ""}<ArrowUpRight size={13} aria-hidden="true" /></Link>)}
                    </nav>
                </section>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center gap-1.5"><Check size={13} aria-hidden="true" />Based on saved workspace records</span>
                <span>Monthly targets &middot; Savings counted once &middot; Recurring entries require confirmation</span>
            </div>
            {entryKind && canWorkspace(workspace, entryKind, "add") && <Modal isOpen onOpenChange={(open) => { if (!open) setEntryKind(null); }}>
                <Modal.Backdrop>
                    <Modal.Container size="lg">
                        <Modal.Dialog>
                            <Modal.Header className="pr-16"><Modal.Heading>Add {financeKindLabels[entryKind].toLowerCase()}</Modal.Heading><Modal.CloseTrigger aria-label="Close add record form" /></Modal.Header>
                            <Modal.Body>
                                <FinanceEntryForm
                                    key={entryKind}
                                    kind={entryKind}
                                    initialValues={{
                                        name: "",
                                        amount: "",
                                        date: today >= dates.start && today <= dates.end ? today : dates.start,
                                        budgetGroup: entryKind === "savings" ? "savings" : getFinanceGroups(entryKind, groups)[0] ?? "needs",
                                        notes: "",
                                    }}
                                    groups={groups}
                                    currency={currency}
                                    isEditing={false}
                                    onSave={addEntry}
                                    onCancel={() => setEntryKind(null)}
                                />
                            </Modal.Body>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>}
            <Modal isOpen={isConfirmOpen && canViewRecurring && canGenerate} onOpenChange={setIsConfirmOpen}>
                <Modal.Backdrop>
                    <Modal.Container size="lg">
                        <Modal.Dialog role="alertdialog" className="recurring-modal">
                            <Modal.Header><Modal.Heading>Generate this cycle's entries?</Modal.Heading></Modal.Header>
                            <Modal.Body className="flex flex-col gap-3">
                                <p className="text-sm">{displayFinanceDate(cycle.start)} - {displayFinanceDate(cycle.end)} &middot; {workspace.name}</p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">These are recorded entries, not reminders or automatic payments. All will be dated {displayFinanceDate(cycle.start)}. Savings are recorded once, under Financial Goals.</p>
                                <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {pending.map((template) => (
                                        <li key={template.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                                            <span className="min-w-0 break-words">{template.name} <span className="text-gray-500 dark:text-gray-400">({financeKindLabels[template.kind]})</span></span>
                                            <span className="font-medium">{money(template.amount)}</span>
                                        </li>
                                    ))}
                                </ul>
                                {groups.filter((group) => {
                                    if (!rule) return false;
                                    const total = sumEntryAmounts([
                                        ...recurringEntries.filter((entry) => entry.kind !== "income" && entry.budgetGroup === group),
                                        ...pending.filter((template) => template.kind !== "income" && template.budgetGroup === group),
                                    ]);
                                    return total > configuredTargets[group];
                                }).length > 0 && <p role="alert" className="text-sm text-amber-800 dark:text-amber-200">These entries will put one or more groups over their saved workspace targets. You can still generate them; budget warnings will be shown on the records pages.</p>}
                            </Modal.Body>
                            <Modal.Footer>
                                <Button variant="secondary" autoFocus onPress={() => setIsConfirmOpen(false)}>Cancel</Button>
                                <Button variant="primary" isDisabled={isPending || pending.length === 0 || invalid.length > 0} onPress={async () => {
                                    if (isPending) return;
                                    try {
                                        const count = await generateCycle(cycle.start);
                                        setIsConfirmOpen(false);
                                        if (count === 0) toast.warning("No new recurring items to apply for this cycle.");
                                        else toast.success(`Generated ${count} recurring ${count === 1 ? "entry" : "entries"} dated ${displayFinanceDate(cycle.start)}. Choose record dates that include this day to view them.`);
                                    } catch (error) {
                                        toast.warning(extractApiErrorMessage(error));
                                    }
                                }}>{isPending ? "Generating..." : "Confirm generation"}</Button>
                            </Modal.Footer>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
        </div>
    );
}
