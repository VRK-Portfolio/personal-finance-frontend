import { z } from "zod";
import { workspaceAccessSchema } from "./workspace-access.type";

export const BudgetRules  = ["50-30-20", "70-20-10", "50-20-20-10", "30-20-40-10", "60-20-20", "custom"] as const;

export const budgetRuleSchema = z.enum(BudgetRules);

export const budgetPercentageSchema = z.number("Enter a percentage").min(0).max(100).multipleOf(0.01, "Use up to two decimal places");
export const customBudgetPercentagesSchema = z.object({
        needs: budgetPercentageSchema,
        wants: budgetPercentageSchema,
        savings: budgetPercentageSchema,
        debt: budgetPercentageSchema.optional(),
}).refine((values) => Object.values(values).reduce((sum, value) => sum + Math.round((value ?? 0) * 100), 0) === 10000, {
        message: "Custom percentages must total exactly 100%",
});

export const workspaceSchema = z.object({
        id: z.uuid(),
        access: workspaceAccessSchema.optional(),
        name: z.string().trim().min(3, "Workspace name must be at least 3 characters").max(100, "Workspace name cannot exceed 100 characters"),
        currency: z.currencyCode().default("INR").optional(),
        budgetRule: budgetRuleSchema.default("50-30-20").optional(),
        customBudgetPercentages: customBudgetPercentagesSchema.nullable().optional(),
        incomePerMonth: z.number().nullable(),
        essentialExpenseTargetPerMonth: z.number().nullable(),
        savingsContributionPerMonth: z.number().nullable(),
        totalLiabilities: z.number().nullable(),
        cycleStartDate: z.number("Month start date is required").int().min(1, 'Month start date must be at least 1').max(28, 'Month start date cannot be greater than 28').default(1).optional(),
        createdAt: z.string().optional(),
        havingLiabilities: z.boolean().default(false).optional(),
        updatedAt: z.string().optional(),
        discretionaryExpenseTargetPerMonth: z.number().nullable(),
        debtPartialPayment: z.number().nullable(),
});

export type WorkspaceType = z.infer<typeof workspaceSchema> & {

};

export const createWorkspaceSchema = workspaceSchema.omit({ id: true, access: true, createdAt: true, updatedAt: true });
export type CreateWorkspaceType = z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema = workspaceSchema.omit({ access: true, createdAt: true, updatedAt: true });
export type UpdateWorkspaceType = z.infer<typeof updateWorkspaceSchema>;