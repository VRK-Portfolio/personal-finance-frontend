import { Card, Form, Label, TextField, Typography, Select, ListBox, Input, Button, FieldError, Surface, Chip, Modal, toast } from "@heroui/react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { Control } from "react-hook-form";
import type { UpdateWorkspaceType, WorkspaceType } from "../../../@types/workspace.type";
import { budgetPercentageSchema, customBudgetPercentagesSchema } from "../../../@types/workspace.type";
import { budgetGroupLabels, budgetGroups } from "../../../@types/budget-group.type";
import { useDeleteWorkspace, useGetSelectedWorkspace, useUpdateWorkspace, useWorkspace } from "../../../hooks/workspace.hook";
import { CreditCard, Home, Plus, ShoppingBag, Target, Wallet } from "lucide-react";
import { CreateWorkspace } from "../../../components/create-workspace/create-workspace";
import { useState } from "react";
import { toNumberOrNull } from "../../../libs/utils";
import { budgetRules, getBudgetRule, getBudgetTargets } from "./budget-rule";
import { extractApiErrorMessage } from "../../../libs/api";
import { canWorkspace } from "../../../libs/workspace-access";
import { PageHeader } from "../../../components/app/page-header/page-header";
import { AppPageSkeleton } from "../../../components/app/app-loading/app-loading";

type NumericWorkspaceField = "incomePerMonth" | typeof targetFields[number]["name"] | typeof liabilityFields[number]["name"];

type WorkspaceFormValues = {
    [Key in keyof WorkspaceType]: Key extends NumericWorkspaceField ? WorkspaceType[Key] | string | null
        : Key extends "customBudgetPercentages" ? Record<typeof budgetGroups[number], number | null> | null
        : WorkspaceType[Key];
};

const targetFields = [
    { name: "essentialExpenseTargetPerMonth", label: "Essential Expenses (Target, including EMI)", placeholder: "Enter essential expenses including EMI" },
    { name: "discretionaryExpenseTargetPerMonth", label: "Discretionary Expenses (Target)", placeholder: "Enter discretionary expenses target" },
    { name: "savingsContributionPerMonth", label: "Savings / Investment Contribution (Target)", placeholder: "Enter savings contribution per month" },
] as const;

const liabilityFields = [
    { name: "totalLiabilities", label: "Total Liabilities", placeholder: "Enter total liabilities" },
    { name: "debtPartialPayment", label: "Debt Partial Payment", placeholder: "Enter Debt Partial Payment" },
] as const;

const allocationCategories = [
    { name: "needs", label: "Needs", color: "bg-blue-700", iconClass: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200", Icon: Home, description: "Rents, Utilities, EMI" },
    { name: "wants", label: "Wants", color: "bg-purple-700", iconClass: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200", Icon: ShoppingBag, description: "Entertainment, Dining etc.." },
    { name: "savings", label: "Financial Goals", color: "bg-emerald-700", iconClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200", Icon: Target, description: "Emergency Fund, Retirement, SIP etc.." },
    { name: "debt", label: "Debt", color: "bg-amber-700", iconClass: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200", Icon: CreditCard, description: "Debt Partial Payment" },
] as const;

type WorkspaceInputProps = {
    control: Control<WorkspaceFormValues>;
    name: "name" | "currency" | NumericWorkspaceField;
    label: string;
    placeholder: string;
    disabled?: boolean;
    onValueChange?: () => void;
};

function WorkspaceInput({ control, name, label, placeholder, disabled = false, onValueChange }: WorkspaceInputProps) {
    const isNumeric = name !== "name" && name !== "currency";

    return (
        <Controller
            name={name}
            control={control}
            render={({ field, fieldState }) => (
                <TextField
                    name={field.name}
                    value={field.value == null ? "" : String(field.value)}
                    onChange={(value) => {
                        if (!isNumeric || /^(?:\d+(?:\.\d*)?)?$/.test(value)) {
                            field.onChange(value);
                            onValueChange?.();
                        }
                    }}
                    onBlur={field.onBlur}
                    isInvalid={fieldState.invalid}
                    isDisabled={disabled}
                >
                    <Label htmlFor={name}>{label}</Label>
                    <Input
                        id={name}
                        ref={field.ref}
                        type="text"
                        inputMode={isNumeric ? "decimal" : undefined}
                        placeholder={placeholder}
                    />
                    <FieldError>{fieldState.error?.message}</FieldError>
                </TextField>
            )}
        />
    );
}

function getAllocationSummary(data: Partial<WorkspaceFormValues>) {
    const rule = getBudgetRule(data);
    const ruleError = rule ? null : data.budgetRule === "custom"
        ? "Enter percentages from 0 to 100 with up to two decimal places, totaling exactly 100%."
        : "Choose a supported budget rule.";
    const amounts = {
        needs: data.essentialExpenseTargetPerMonth,
        wants: data.discretionaryExpenseTargetPerMonth,
        savings: data.savingsContributionPerMonth,
        debt: data.debtPartialPayment,
    };
    const income = toNumberOrNull(data.incomePerMonth ?? "") ?? 0;
    const allocations = allocationCategories
        .filter(({ name }) => rule?.data[name] !== undefined)
        .map((category) => {
            const amount = toNumberOrNull(amounts[category.name] ?? "") ?? 0;
            return {
                ...category,
                amount,
                targetPercent: rule?.data[category.name] ?? 0,
                percent: income > 0 ? amount / income * 100 : 0,
            };
        });
    const totalAmount = allocations.reduce((sum, item) => sum + item.amount, 0);
    const tolerance = Number.EPSILON * Math.max(1, totalAmount, income) * allocations.length;
    const exceedsIncome = totalAmount - income > tolerance;
    const allocationError = ruleError ?? (exceedsIncome
        ? income > 0
            ? "Actual allocation exceeds 100% of monthly income. Reduce your allocations or increase your income before updating."
            : "Enter a positive monthly income to cover your allocations before updating."
        : null);

    return {
        allocations,
        targetTotal: allocations.reduce((sum, item) => sum + item.targetPercent, 0),
        actualTotal: income > 0 ? totalAmount / income * 100 : 0,
        surplusAmount: income - totalAmount,
        allocationError,
        ruleError,
    };
}

function useAllocationSummary(control: Control<WorkspaceFormValues>) {
    const [selectedRule, customBudgetPercentages, incomeValue, needs, savings, wants, debt] = useWatch({
        control,
        name: [
            "budgetRule",
            "customBudgetPercentages",
            "incomePerMonth",
            "essentialExpenseTargetPerMonth",
            "savingsContributionPerMonth",
            "discretionaryExpenseTargetPerMonth",
            "debtPartialPayment",
        ],
    });
    return getAllocationSummary({
        budgetRule: selectedRule,
        customBudgetPercentages,
        incomePerMonth: incomeValue,
        essentialExpenseTargetPerMonth: needs,
        savingsContributionPerMonth: savings,
        discretionaryExpenseTargetPerMonth: wants,
        debtPartialPayment: debt,
    });
}

function UpdateWorkspaceButton({ control, isPending }: { control: Control<WorkspaceFormValues>; isPending: boolean }) {
    const { allocationError } = useAllocationSummary(control);

    return (
        <Button type="submit" variant="primary" className="w-full sm:w-auto" isDisabled={!!allocationError || isPending}>
            {isPending ? "Updating..." : "Update Workspace"}
        </Button>
    );
}

function AllocationPreview({ control }: { control: Control<WorkspaceFormValues> }) {
    const { allocations, targetTotal, actualTotal, surplusAmount, allocationError, ruleError } = useAllocationSummary(control);

    if (ruleError) {
        return <Surface><Card.Header><h2 className="app-panel-title">Rule & Allocation Preview</h2></Card.Header><Card.Content><p role="alert" className="text-danger">{ruleError}</p></Card.Content></Surface>;
    }

    return (
        <Surface className="xl:sticky xl:top-23">
            <Card.Header className="mb-5">
                <p className="app-eyebrow">Live budget preview</p>
                <h2 className="app-panel-title">Rule & Allocation Preview</h2>
            </Card.Header>
            <Card.Content>
                {allocationError && (
                    <p role="alert" className="text-danger mb-4">{allocationError}</p>
                )}
                <div className="mb-4 rounded-xl border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                    <Typography type="body" className="mb-4 text-sm font-semibold">Targeted Budget</Typography>
                    <div className="flex flex-wrap gap-2">
                        {allocations.map(({ name, label, targetPercent, iconClass }) => (
                            <Chip key={name} className={iconClass}>{label} - {targetPercent}%</Chip>
                        ))}
                        <Chip className="bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200">Surplus - {100 - targetTotal}%</Chip>
                    </div>
                    <div className="flex gap-0.5 mt-4 overflow-hidden rounded-md">
                        {allocations.map(({ name, color, targetPercent }) => (
                            <div key={name} className="min-w-0" style={{ flex: `0 1 ${targetPercent}%` }}>
                                <span className={`${color} h-6 w-full block text-xs p-1 px-2 text-white`}>{targetPercent}%</span>
                            </div>
                        ))}
                    </div>
                </div>

                {actualTotal !== 0 && (
                    <div className="mb-4 rounded-xl border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                        <Typography type="body" className="mb-3 text-sm font-semibold">Actual Budget Allocation</Typography>
                        <div className="flex flex-wrap gap-2">
                            {allocations.map(({ name, label, percent, iconClass }) => (
                                <Chip key={name} className={iconClass}>{label} - {Math.round(percent)}%</Chip>
                            ))}
                            <Chip className={surplusAmount < 0 ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200"}>
                                Surplus - {Math.round(100 - actualTotal)}%
                            </Chip>
                        </div>
                        <div className="flex gap-0.5 mt-3 overflow-hidden rounded-md">
                            {allocations.filter(({ percent }) => percent > 0).map(({ name, color, percent }) => (
                                <div key={name} className="min-w-0" style={{ flex: `0 1 ${percent}%` }}>
                                    <span className={`${color} h-6 w-full block text-xs p-1 px-2 text-white`}>
                                        {Math.round(percent)}%
                                    </span>
                                </div>
                            ))}
                            {actualTotal < 100 && (
                                <div className="min-w-0 bg-slate-600 h-6" style={{ flex: `1 1 ${100 - actualTotal}%` }}>
                                    <span className="h-6 w-full block text-xs p-1 px-2 text-white">
                                        {Math.round(100 - actualTotal)}%
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {allocations.map(({ name, label, amount, percent, targetPercent, iconClass, Icon, description }) => {
                    const difference = Math.round(percent - targetPercent);
                    const isFavorable = name === "savings" || name === "debt"
                        ? difference > 0
                        : difference < 0;
                    return (
                        <div key={name} className="app-list-row grid grid-cols-1 items-center gap-2 sm:grid-cols-3 sm:gap-3">
                            <div className="allocation-details flex min-w-0 gap-3 items-start sm:col-span-2">
                                <div className={`icon shrink-0 rounded-xl p-2 ${iconClass}`}>
                                    <Icon size={20} />
                                </div>
                                <div className="flex min-w-0 flex-col gap-1">
                                    <Typography type="body" className="flex flex-wrap items-center gap-2">
                                        <span>{label}</span>
                                        <Chip variant="soft" className={iconClass}>{Math.round(percent)}%</Chip>
                                        {difference !== 0 && (
                                            <Chip
                                                variant="soft"
                                                className={`max-w-full ${isFavorable ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200" : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"}`}
                                            >
                                                {difference > 0
                                                    ? `Exceeded Target by + ${difference}%`
                                                    : `ShortFall by - ${Math.abs(difference)}%`}
                                            </Chip>
                                        )}
                                    </Typography>
                                    <Typography type="body-sm" className="text-gray-500 dark:text-gray-400">{description}</Typography>
                                </div>
                            </div>
                            <Typography type="body" className="pl-12 font-semibold tabular-nums sm:pl-0 sm:text-right">
                                Rs. {amount.toLocaleString()}
                            </Typography>
                        </div>
                    );
                })}
                <div className="app-list-row grid grid-cols-1 items-center gap-2 sm:grid-cols-3 sm:gap-3">
                    <div className="allocation-details flex min-w-0 gap-3 items-start sm:col-span-2">
                        <div className={`icon shrink-0 rounded-xl p-2 ${surplusAmount < 0 ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200"}`}>
                            <Wallet size={20} aria-hidden="true" />
                        </div>
                        <div className="flex flex-col">
                            <Typography type="body">Surplus</Typography>
                            <Typography type="body-sm" className="text-gray-500 dark:text-gray-400">
                                Monthly income remaining after allocations
                            </Typography>
                        </div>
                    </div>
                    <Typography type="body" className={`pl-12 font-semibold tabular-nums sm:pl-0 sm:text-right ${surplusAmount < 0 ? "text-danger" : ""}`}>
                        Rs. {surplusAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </Typography>
                </div>
            </Card.Content>
        </Surface>
    );
}

function CustomBudgetInputs({ control, onValueChange }: { control: Control<WorkspaceFormValues>; onValueChange: () => void }) {
    const selectedRule = useWatch({ control, name: "budgetRule" });
    const percentages = useWatch({ control, name: "customBudgetPercentages" });
    if (selectedRule !== "custom") return null;
    const values = budgetGroups.map((group) => percentages?.[group]);
    const total = values.reduce<number>((sum, value) => sum + (typeof value === "number" && Number.isFinite(value) ? Math.round(value * 100) : 0), 0) / 100;
    const valid = customBudgetPercentagesSchema.safeParse(percentages).success;

    return (
        <fieldset className="min-w-0 rounded-md border border-gray-200 p-3 dark:border-gray-700">
            <legend className="px-1 text-sm font-medium">Custom budget percentages</legend>
            <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">Allocate exactly 100%. Set Debt to 0 if you do not need a separate debt budget.</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {budgetGroups.map((group) => (
                    <Controller key={group} name={`customBudgetPercentages.${group}`} control={control} render={({ field }) => {
                        const parsed = budgetPercentageSchema.safeParse(field.value);
                        return (
                            <TextField name={field.name} value={field.value == null ? "" : String(field.value)} onChange={(value) => {
                                field.onChange(value.trim() === "" || !Number.isFinite(Number(value)) ? null : Number(value));
                                onValueChange();
                            }} onBlur={field.onBlur} isInvalid={!parsed.success} isRequired>
                                <Label>{budgetGroupLabels[group]} (%)</Label>
                                <Input ref={field.ref} type="number" inputMode="decimal" min={0} max={100} step={0.01} />
                                <FieldError>{parsed.success ? undefined : parsed.error.issues[0]?.message}</FieldError>
                            </TextField>
                        );
                    }} />
                ))}
            </div>
            <p role="status" aria-live="polite" className={`mt-3 text-sm ${valid ? "text-emerald-700 dark:text-emerald-300" : "text-danger"}`}>Total: {total}% / 100%</p>
        </fieldset>
    );
}

const Workspace = () => {
    const { workspaceData, workspaceIsLoading, workspaceError } = useWorkspace();
    const { updateWorkspace, updateWorkspacePending } = useUpdateWorkspace();
    const { deleteWorkspace, deleteWorkspacePending } = useDeleteWorkspace();
    const { selectedWorkspace } = useGetSelectedWorkspace();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [workspaceToDelete, setWorkspaceToDelete] = useState<Pick<WorkspaceType, "id" | "name"> | null>(null);
    const activeWorkspace = workspaceData?.find((ws) => String(ws.id) === selectedWorkspace) ?? workspaceData?.[0];
    const { control, getValues, setValue, handleSubmit, formState: { isSubmitting } } = useForm<WorkspaceFormValues>({
        defaultValues: {
            name: "",
            currency: "INR",
            budgetRule: "50-30-20",
            cycleStartDate: 1,
            essentialExpenseTargetPerMonth: 0,
            savingsContributionPerMonth: 0,
            totalLiabilities: 0,
            incomePerMonth: 0,
            havingLiabilities: false,
            discretionaryExpenseTargetPerMonth: 0,
            debtPartialPayment: 0,
        },
        values: activeWorkspace ? {
            ...activeWorkspace,
            customBudgetPercentages: activeWorkspace.customBudgetPercentages
                ? { ...activeWorkspace.customBudgetPercentages, debt: activeWorkspace.customBudgetPercentages.debt ?? 0 }
                : null,
        } : undefined,
    });

    const hasLiabilities = useWatch({ control, name: "havingLiabilities" });
    const canEdit = canWorkspace(activeWorkspace, "workspace", "edit");
    const isOwner = activeWorkspace?.access?.isOwner === true;

    const populateBudgetTargets = () => {
        const values = getValues();
        const targets = getBudgetTargets(values, toNumberOrNull(values.incomePerMonth ?? ""));
        if (!targets) return;
        for (const name of [...targetFields, liabilityFields[1]].map((field) => field.name)) {
            setValue(name, targets[name], { shouldDirty: true });
        }
    };

    const onSubmit = async (data: WorkspaceFormValues) => {
        if (updateWorkspacePending || deleteWorkspacePending || workspaceToDelete) return;
        const { allocationError } = getAllocationSummary(data);
        if (allocationError) {
            toast.warning(allocationError);
            return;
        }
        if (!data.id) {
            toast.warning("Select a workspace before updating.");
            return;
        }
        let customBudgetPercentages: UpdateWorkspaceType["customBudgetPercentages"] = null;
        if (data.budgetRule === "custom") {
            const parsed = customBudgetPercentagesSchema.safeParse(data.customBudgetPercentages);
            if (!parsed.success) {
                toast.warning(parsed.error.issues[0]?.message ?? "Enter a valid custom budget split.");
                return;
            }
            customBudgetPercentages = parsed.data;
        }
        const payload: UpdateWorkspaceType = {
            id: data.id,
            name: data.name,
            currency: data.currency,
            budgetRule: data.budgetRule,
            customBudgetPercentages,
            havingLiabilities: data.havingLiabilities,
            cycleStartDate: toNumberOrNull(data.cycleStartDate ?? "") ?? 1,
            essentialExpenseTargetPerMonth: toNumberOrNull(data.essentialExpenseTargetPerMonth ?? ""),
            discretionaryExpenseTargetPerMonth: toNumberOrNull(data.discretionaryExpenseTargetPerMonth ?? ""),
            savingsContributionPerMonth: toNumberOrNull(data.savingsContributionPerMonth ?? ""),
            totalLiabilities: toNumberOrNull(data.totalLiabilities ?? ""),
            incomePerMonth: toNumberOrNull(data.incomePerMonth ?? ""),
            debtPartialPayment: toNumberOrNull(data.debtPartialPayment ?? ""),
        };
        try {
            const response = await updateWorkspace(payload);
            toast.success(response.message || "Workspace updated successfully");
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    };

    const handleDelete = async () => {
        if (!workspaceToDelete || deleteWorkspacePending || updateWorkspacePending || isSubmitting) return;
        try {
            const response = await deleteWorkspace(workspaceToDelete.id);
            setWorkspaceToDelete(null);
            toast.success(response.message || "Workspace deleted successfully");
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    };

    if (workspaceError) return <p role="alert" className="text-danger">{extractApiErrorMessage(workspaceError)}</p>;
    if (workspaceIsLoading) return <AppPageSkeleton variant="workspace" />;
    if (activeWorkspace && !canWorkspace(activeWorkspace, "workspace")) return <p role="alert">You do not have View access to workspace settings.</p>;

    return (
        <div className="app-page cmp-workspace">
            <PageHeader title="Workspace Settings" eyebrow="Planning & preferences"
                description="Configure your monthly cycle, targets, liabilities, and budget rules."
                actions={<Button variant="primary" onPress={() => setIsModalOpen(true)}>
                        <Plus size={16} aria-hidden="true" />
                        New Workspace
                    </Button>} />
            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
                <Surface>
                    <Card.Header className="mb-5">
                        <p className="app-eyebrow">Workspace setup</p>
                        <h2 className="app-panel-title">Workspace & Cycle</h2>
                        <p className="app-panel-description">Set your plan. Preview allocation changes as you go.</p>
                    </Card.Header>
                    <Card.Content>
                        <Form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
                            {!canEdit && <p role="note" className="text-sm text-gray-500 dark:text-gray-400">You have View access. Ask the workspace owner for Edit access to change settings.</p>}
                            <fieldset disabled={!canEdit} className="flex min-w-0 flex-col gap-4">
                            <WorkspaceInput control={control} name="name" label="Workspace Name" placeholder="Enter workspace name" />
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <WorkspaceInput control={control} name="incomePerMonth" label="Monthly Income (Target)" placeholder="Enter monthly income" onValueChange={populateBudgetTargets} />
                                <WorkspaceInput control={control} name="currency" label="Currency" placeholder="Enter currency" />
                            </div>
                            <Controller
                                name="budgetRule"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <TextField className="select-box" isInvalid={fieldState.invalid}>
                                        <Select name={field.name} value={field.value} onChange={(value) => {
                                            if (value === "custom" && field.value !== "custom") {
                                                const previous = getBudgetRule({ budgetRule: field.value, customBudgetPercentages: getValues("customBudgetPercentages") });
                                                if (previous) {
                                                    setValue("customBudgetPercentages", {
                                                        needs: previous.data.needs ?? 0,
                                                        wants: previous.data.wants ?? 0,
                                                        savings: previous.data.savings ?? 0,
                                                        debt: previous.data.debt ?? 0,
                                                    }, { shouldDirty: true });
                                                }
                                            }
                                            field.onChange(value);
                                            populateBudgetTargets();
                                        }} onBlur={field.onBlur}>
                                            <Label>Budget Rule: Needs / Wants / Financial Goals</Label>
                                            <Select.Trigger ref={field.ref}>
                                                <Select.Value />
                                                <Select.Indicator />
                                            </Select.Trigger>
                                            <Select.Popover>
                                                <ListBox>
                                                    {Object.entries(budgetRules).map(([id, rule]) => (
                                                        <ListBox.Item id={id} key={id} textValue={rule.label}>
                                                            {rule.label}
                                                            <ListBox.ItemIndicator />
                                                        </ListBox.Item>
                                                    ))}
                                                    <ListBox.Item id="custom" textValue="Custom percentages">Custom percentages<ListBox.ItemIndicator /></ListBox.Item>
                                                </ListBox>
                                            </Select.Popover>
                                            <FieldError>{fieldState.error?.message}</FieldError>
                                        </Select>
                                    </TextField>
                                )}
                            />
                            <CustomBudgetInputs control={control} onValueChange={populateBudgetTargets} />
                            <p className="app-notice">
                                Targets auto-fill when income or a valid budget split changes. You can adjust them below.
                            </p>
                            <h3 className="app-form-section-title">Monthly targets</h3>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                {targetFields.map((field) => <WorkspaceInput key={field.name} control={control} {...field} />)}
                            </div>
                            <h3 className="app-form-section-title">Liabilities</h3>
                            <Controller
                                name="havingLiabilities"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <TextField isInvalid={fieldState.invalid}>
                                        <Label>Having Liabilities?</Label>
                                        <div className="flex gap-2" role="group" aria-label="Having Liabilities?">
                                            {(["yes", "no"] as const).map((option) => {
                                                const isSelected = field.value === (option === "yes");
                                                return (
                                                    <Button
                                                        key={option}
                                                        type="button"
                                                        className={isSelected ? "" : "text-black dark:text-gray-100"}
                                                        variant={isSelected ? "primary" : "secondary"}
                                                        aria-pressed={isSelected}
                                                        onBlur={field.onBlur}
                                                        onPress={() => field.onChange(option === "yes")}
                                                    >
                                                        {option.charAt(0).toUpperCase() + option.slice(1)}
                                                    </Button>
                                                );
                                            })}
                                        </div>
                                        <FieldError>{fieldState.error?.message}</FieldError>
                                    </TextField>
                                )}
                            />
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                {liabilityFields.map((field) => (
                                    <WorkspaceInput key={field.name} control={control} disabled={hasLiabilities === false} {...field} />
                                ))}
                            </div>
                            </fieldset>
                            <div className="app-form-actions">
                                {isOwner && <Button
                                    type="button"
                                    variant="danger-soft"
                                    className="w-full sm:mr-auto sm:w-auto"
                                    isDisabled={!activeWorkspace || updateWorkspacePending || isSubmitting || deleteWorkspacePending}
                                    onPress={() => {
                                        if (activeWorkspace) {
                                            setWorkspaceToDelete({ id: activeWorkspace.id, name: activeWorkspace.name });
                                        }
                                    }}
                                >
                                    Delete Workspace
                                </Button>}
                                {canEdit && <UpdateWorkspaceButton control={control} isPending={updateWorkspacePending || isSubmitting || deleteWorkspacePending || !!workspaceToDelete} />}
                            </div>
                        </Form>
                    </Card.Content>
                </Surface>
                <AllocationPreview control={control} />
            </div>
            <Modal isOpen={isModalOpen} onOpenChange={setIsModalOpen}>
                <Modal.Backdrop>
                    <Modal.Container size="lg">
                        <Modal.Dialog aria-label="Create workspace">
                            <Modal.CloseTrigger aria-label="Close create workspace form" />
                            <Modal.Body>
                                <CreateWorkspace onSuccess={() => setIsModalOpen(false)} />
                            </Modal.Body>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
            <Modal
                isOpen={!!workspaceToDelete}
                onOpenChange={(isOpen) => {
                    if (!isOpen && !deleteWorkspacePending) setWorkspaceToDelete(null);
                }}
            >
                <Modal.Backdrop isDismissable={!deleteWorkspacePending} isKeyboardDismissDisabled={deleteWorkspacePending}>
                    <Modal.Container size="sm">
                        <Modal.Dialog role="alertdialog">
                            <Modal.Header>
                                <Modal.Heading>Delete workspace?</Modal.Heading>
                            </Modal.Header>
                            <Modal.Body>
                                <Typography type="body">
                                    Are you sure you want to delete "{workspaceToDelete?.name}"? This action cannot be undone.
                                </Typography>
                            </Modal.Body>
                            <Modal.Footer>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    autoFocus
                                    isDisabled={deleteWorkspacePending}
                                    onPress={() => setWorkspaceToDelete(null)}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    variant="danger"
                                    isDisabled={deleteWorkspacePending}
                                    onPress={handleDelete}
                                >
                                    {deleteWorkspacePending ? "Deleting..." : "Confirm Delete"}
                                </Button>
                            </Modal.Footer>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
        </div>
    );
};

export default Workspace;
