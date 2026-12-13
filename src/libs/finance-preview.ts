import { z } from "zod";
import { budgetGroups } from "../@types/budget-group.type";
import type { RecurringPaymentStatus } from "./recurring-payments";

export type FinanceKind = "income" | "expense" | "savings";
export type BudgetGroup = typeof budgetGroups[number];
export type FinanceDateRange = { start: string; end: string };

export type FinanceBalance = FinanceDateRange & {
    openingBalance: number;
    income: number;
    expenses: number;
    savings: number;
    netMovement: number;
    closingBalance: number;
};

export const financeDateRangeSchema = z.object({
    start: z.iso.date(),
    end: z.iso.date(),
}).refine(({ start, end }) => start <= end, "Start date must be on or before end date");

export function financeModulePath(kind: FinanceKind, dates?: FinanceDateRange) {
    const path = `/app/${kind === "expense" ? "expenses" : kind}`;
    return dates ? `${path}?${new URLSearchParams(dates)}` : path;
}

export const financeEntrySchema = z.object({
    name: z.string().trim().min(1, "Enter a name or source"),
    amount: z.string().regex(/^\d+(?:\.\d{1,2})?$/, "Enter an amount with up to 2 decimal places")
        .refine((value) => Number(value) > 0 && Number(value) <= Number.MAX_SAFE_INTEGER / 100, "Enter a positive amount within the supported range"),
    date: z.iso.date("Enter a valid date"),
    budgetGroup: z.enum(budgetGroups),
    notes: z.string().trim(),
});

export type FinanceEntryValues = z.infer<typeof financeEntrySchema>;
export type FinanceEntry = Omit<FinanceEntryValues, "amount"> & {
    id: string;
    kind: FinanceKind;
    amount: number;
    recurringTemplateId?: string;
    recurringCycleStart?: string;
    isRecurringAllotment?: boolean;
    recurringStatus?: Exclude<RecurringPaymentStatus, "unpaid">;
    recurringAllottedAmount?: number;
};

export type RecurringTemplateDefaults = {
    defaultPaymentStatus: RecurringPaymentStatus;
    defaultPartialAmount: number;
};

export type RecurringTemplate = Pick<FinanceEntry, "id" | "name" | "kind" | "amount" | "budgetGroup" | "notes"> & Partial<RecurringTemplateDefaults> & {
    isActive: boolean;
};

export type RecurringPreview = {
    templates: RecurringTemplate[];
    applications: { templateId: string; cycleStart: string }[];
};

export const financeKindLabels: Record<FinanceKind, string> = {
    income: "Income",
    expense: "Expense",
    savings: "Savings",
};

export function getFinanceGroups(kind: FinanceKind, groups: readonly BudgetGroup[]) {
    return groups.filter((group) => kind === "income" || (kind === "savings" ? group === "savings" : group !== "savings"));
}

export function getFinanceKind(entry: Pick<FinanceEntry, "kind" | "budgetGroup">): FinanceKind {
    return entry.kind === "expense" && entry.budgetGroup === "savings" ? "savings" : entry.kind;
}

export function displayFinanceDate(value: string) {
    return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function getPendingRecurring(state: RecurringPreview, entries: FinanceEntry[], cycleStart: string) {
    const appliedIds = new Set([
        ...state.applications.filter((application) => application.cycleStart === cycleStart).map((application) => application.templateId),
        ...entries.filter((entry) => entry.recurringCycleStart === cycleStart).map((entry) => entry.recurringTemplateId),
    ]);
    return state.templates.filter((template) => template.isActive && !appliedIds.has(template.id));
}

export function localDate(date: Date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function getWorkspaceCycle(startDay: number, offset = 0, today = new Date()) {
    const month = today.getMonth() - (today.getDate() < startDay ? 1 : 0) + offset;
    const start = new Date(today.getFullYear(), month, startDay);
    const end = new Date(today.getFullYear(), month + 1, startDay);
    end.setDate(end.getDate() - 1);
    return { start: localDate(start), end: localDate(end) };
}

export function sumEntryAmounts(entries: { amount: number }[]) {
    return entries.reduce((sum, entry) => sum + Math.round(entry.amount * 100), 0) / 100;
}

export function budgetAmount(incomeTarget: number, percent: number) {
    return Math.round(incomeTarget * percent) / 100;
}
