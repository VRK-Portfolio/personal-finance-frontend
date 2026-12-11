import { customBudgetPercentagesSchema } from "../../../@types/workspace.type";
import type { WorkspaceType } from "../../../@types/workspace.type";
import type { BudgetGroup } from "../../../libs/finance-preview";

type BudgetRuleDefinition = { label: string; data: Record<string, number> };

export const budgetRules: Record<string, BudgetRuleDefinition> = {
    "60-20-20": {
        label: "60-20-20 (Needs/Wants/Savings)",
        data: { needs: 60, wants: 20, savings: 20 },
    },
    "50-30-20": {
        "label": "50-30-20 (Needs/Wants/Savings)",
        data: {
            needs: 50,
            wants: 30,
            savings: 20,
        }

    },
    "70-20-10": {
        "label": "70-20-10 (Needs/Wants/Savings)",
        data: {
            needs: 70,
            wants: 20,
            savings: 10,
        }
    },
    "50-20-20-10": {
        "label": "50-20-20-10 (Needs/Wants/Savings/Debt)",
        data: {
            needs: 50,
            wants: 20,
            savings: 20,
            debt: 10,
        }
    },
    "30-20-40-10": {
        "label": "30-20-40-10 (Needs/Wants/Savings/Debt)",
        data: {
            needs: 30,
            wants: 20,
            savings: 40,
            debt: 10,
        }
    }
}

export function getBudgetRule(workspace: { budgetRule?: string; customBudgetPercentages?: unknown }): BudgetRuleDefinition | undefined {
    if (workspace.budgetRule !== "custom") {
        return budgetRules[workspace.budgetRule ?? "50-30-20"];
    }
    const parsed = customBudgetPercentagesSchema.safeParse(workspace.customBudgetPercentages);
    if (!parsed.success) return undefined;
    const { needs, wants, savings, debt = 0 } = parsed.data;
    return {
        label: "Custom percentages",
        data: { needs, wants, savings, ...(debt > 0 ? { debt } : {}) },
    };
}

export function getBudgetTargets(workspace: Parameters<typeof getBudgetRule>[0], income: number | null) {
    const rule = getBudgetRule(workspace);
    if (!rule || income === null || !Number.isFinite(income) || income < 0) return undefined;
    const incomeInCents = Math.round(income * 100);
    let allocatedCents = 0;
    let cumulativePercentage = 0;
    const amountFor = (group: string) => {
        cumulativePercentage += Math.round((rule.data[group] ?? 0) * 100);
        const cumulativeCents = Math.round(incomeInCents * cumulativePercentage / 10000);
        const amount = (cumulativeCents - allocatedCents) / 100;
        allocatedCents = cumulativeCents;
        return amount;
    };
    return {
        essentialExpenseTargetPerMonth: amountFor("needs"),
        discretionaryExpenseTargetPerMonth: amountFor("wants"),
        savingsContributionPerMonth: amountFor("savings"),
        debtPartialPayment: amountFor("debt"),
    };
}

export function getConfiguredBudgetTargets(workspace: Pick<WorkspaceType,
    "essentialExpenseTargetPerMonth" | "discretionaryExpenseTargetPerMonth" | "savingsContributionPerMonth" | "debtPartialPayment"
>): Record<BudgetGroup, number> {
    return {
        needs: workspace.essentialExpenseTargetPerMonth ?? 0,
        wants: workspace.discretionaryExpenseTargetPerMonth ?? 0,
        savings: workspace.savingsContributionPerMonth ?? 0,
        debt: workspace.debtPartialPayment ?? 0,
    };
}