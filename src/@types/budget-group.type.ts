export const budgetGroups = ["needs", "wants", "savings", "debt"] as const;

export const budgetGroupLabels = {
    needs: "Needs",
    wants: "Wants",
    savings: "Financial Goals",
    debt: "Debt",
} satisfies Record<typeof budgetGroups[number], string>;
