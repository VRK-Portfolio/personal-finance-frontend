import { budgetGroups } from "../@types/budget-group.type";
import { getFinanceGroups, getWorkspaceCycle, sumEntryAmounts } from "./finance-preview";
import type { FinanceEntry, FinanceKind } from "./finance-preview";

export type AnnualFinancePoint = {
    month: string;
    start: string;
    end: string;
} & Record<FinanceKind, number>;

export function getAnnualFinance(entries: FinanceEntry[], startDay: number, year: number): AnnualFinancePoint[] {
    return Array.from({ length: 12 }, (_, month) => {
        const cycle = getWorkspaceCycle(startDay, month, new Date(year, 0, startDay));
        const records = entries.filter((entry) => entry.date >= cycle.start && entry.date <= cycle.end);
        return {
            ...cycle,
            month: new Date(year, month, 1).toLocaleDateString(undefined, { month: "short" }),
            income: sumEntryAmounts(records.filter((entry) => entry.kind === "income")),
            expense: sumEntryAmounts(records.filter((entry) => entry.kind === "expense")),
            savings: sumEntryAmounts(records.filter((entry) => entry.kind === "savings")),
        };
    });
}

export function getExpenseBreakdown(entries: FinanceEntry[]) {
    return getFinanceGroups("expense", budgetGroups).map((group) => ({
        group,
        amount: sumEntryAmounts(entries.filter((entry) => entry.kind === "expense" && entry.budgetGroup === group)),
    }));
}
