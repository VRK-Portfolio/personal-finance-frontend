import { z } from "zod";

export const BudgetRules  = ["50-30-20", "70-20-10", "50-20-20-10"] as const;

export const budgetRuleSchema = z.enum(BudgetRules);

export const workspaceSchema = z.object({
        id: z.uuid(),
        name: z.string().min(1, "Workspace name is required"),
        currency: z.currencyCode().default("INR").optional(),
        budgetRule: budgetRuleSchema.default("50-30-20").optional(),
        monthlyIncomeTarget: z.number().nullable(),
        cycleStartDate: z.number().min(1, 'Month start date must be at least 1').max(28, 'Month start date cannot be greater than 28').default(1).optional(),
        createdAt: z.string().optional(),
        updatedAt: z.string().optional()
});

export type WorkspaceType = z.infer<typeof workspaceSchema> & {

};

export const createWorkspaceSchema = workspaceSchema.omit({ id: true, createdAt: true, updatedAt: true });
export type CreateWorkspaceType = z.infer<typeof createWorkspaceSchema>;