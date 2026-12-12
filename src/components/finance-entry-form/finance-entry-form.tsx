import { Button, DateField, DatePicker, FieldError, Form, Input, Label, ListBox, Select, TextArea, TextField } from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { parseDate } from "@internationalized/date";
import { useContext, type ComponentProps } from "react";
import { DateFieldStateContext } from "react-aria-components/DateField";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { budgetGroupLabels } from "../../@types/budget-group.type";
import { financeEntrySchema, getFinanceGroups } from "../../libs/finance-preview";
import type { BudgetGroup, FinanceEntryValues, FinanceKind, RecurringTemplateDefaults } from "../../libs/finance-preview";
import { recurringPaymentFormSchema, recurringPaymentLabels } from "../../libs/recurring-payments";
import type { RecurringPaymentStatus } from "../../libs/recurring-payments";
import { FinanceCalendar } from "../finance-calendar/finance-calendar";

type FinanceEntryFormProps = {
    kind: FinanceKind;
    initialValues: FinanceEntryValues;
    groups: BudgetGroup[];
    currency: string;
    isEditing: boolean;
    isRecurring?: boolean;
    recurringDefaults?: RecurringTemplateDefaults;
    onSave: (values: FinanceEntryValues, defaults?: RecurringTemplateDefaults) => Promise<void>;
    onCancel: () => void;
};

function FinanceDateSegment({ segment, onIncomplete }: { segment: ComponentProps<typeof DateField.Segment>["segment"]; onIncomplete: () => void }) {
    const state = useContext(DateFieldStateContext);
    return (
        <span onBlur={(event) => {
            // Incomplete segments retain the previous value in React Aria until all segments are cleared.
            if (!event.currentTarget.parentElement?.contains(event.relatedTarget) && state?.segments.some((item) => item.isEditable && item.isPlaceholder)) {
                onIncomplete();
            }
        }}>
            <DateField.Segment segment={segment} />
        </span>
    );
}

export function FinanceEntryForm({ kind, initialValues, groups, currency, isEditing, isRecurring = false, recurringDefaults, onSave, onCancel }: FinanceEntryFormProps) {
    const allowedGroups = getFinanceGroups(kind, groups);
    const schema = financeEntrySchema.extend({
        defaultPaymentStatus: z.enum(["unpaid", "partial", "paid"]),
        defaultPartialAmount: z.string(),
    }).refine(
        (values) => kind === "income" || allowedGroups.includes(values.budgetGroup),
        { path: ["budgetGroup"], message: "Choose a group included in the current workspace rule" },
    ).superRefine((values, context) => {
        if (!isRecurring) return;
        const parsed = recurringPaymentFormSchema(Number(values.amount)).safeParse({
            status: values.defaultPaymentStatus, amountPaid: values.defaultPartialAmount,
        });
        if (!parsed.success) {
            for (const issue of parsed.error.issues) {
                context.addIssue({ code: "custom", path: ["defaultPartialAmount"], message: issue.message });
            }
        }
    });
    const { control, handleSubmit, formState: { isSubmitting } } = useForm<FinanceEntryValues & { defaultPaymentStatus: RecurringPaymentStatus; defaultPartialAmount: string }>({
        resolver: zodResolver(schema),
        defaultValues: {
            ...initialValues,
            defaultPaymentStatus: recurringDefaults?.defaultPaymentStatus ?? "unpaid",
            defaultPartialAmount: recurringDefaults?.defaultPartialAmount ? String(recurringDefaults.defaultPartialAmount) : "",
        },
    });
    const defaultStatus = useWatch({ control, name: "defaultPaymentStatus" });
    const paymentLabels = recurringPaymentLabels(kind);
    const groupOptions = getFinanceGroups(kind, groups.includes(initialValues.budgetGroup) ? groups : [...groups, initialValues.budgetGroup]);
    const savingsUnavailable = kind === "savings" && !allowedGroups.includes("savings");

    return (
        <Form className="flex flex-col gap-4" validationBehavior="aria" onSubmit={handleSubmit(({ defaultPaymentStatus, defaultPartialAmount, ...values }) => onSave(values, isRecurring ? {
            defaultPaymentStatus,
            defaultPartialAmount: defaultPaymentStatus === "partial" ? Number(defaultPartialAmount) : 0,
        } : undefined))}>
            <Controller name="name" control={control} render={({ field, fieldState }) => (
                <TextField name={field.name} value={field.value} onChange={field.onChange} onBlur={field.onBlur} isRequired isInvalid={fieldState.invalid}>
                    <Label>{kind === "income" ? "Income source" : kind === "savings" ? "Contribution name" : "Expense name"}</Label>
                    <Input ref={field.ref} placeholder={kind === "income" ? "e.g. Salary, freelance project" : kind === "savings" ? "e.g. SIP, emergency fund" : "e.g. Groceries, rent, dining"} />
                    <FieldError>{fieldState.error?.message}</FieldError>
                </TextField>
            )} />
            <div className={`grid grid-cols-1 gap-4 ${isRecurring ? "" : "sm:grid-cols-2"}`}>
                <Controller name="amount" control={control} render={({ field, fieldState }) => (
                    <TextField name={field.name} value={field.value} onChange={field.onChange} onBlur={field.onBlur} isRequired isInvalid={fieldState.invalid}>
                        <Label>{isRecurring ? "Allotment amount" : "Amount"} ({currency})</Label>
                        <Input ref={field.ref} inputMode="decimal" placeholder="0.00" />
                        <FieldError>{fieldState.error?.message}</FieldError>
                    </TextField>
                )} />
                {!isRecurring && <Controller name="date" control={control} render={({ field, fieldState }) => (
                    <DatePicker name={field.name} value={field.value ? parseDate(field.value) : null} onChange={(value) => field.onChange(value?.toString() ?? "")} onBlur={field.onBlur} isRequired isInvalid={fieldState.invalid}>
                        <Label>Date</Label>
                        <DateField.Group fullWidth className="min-h-11 rounded-lg border border-gray-300 shadow-none dark:border-gray-600 sm:min-h-10">
                            <DateField.Input>
                                {(segment) => <FinanceDateSegment segment={segment} onIncomplete={() => field.onChange("")} />}
                            </DateField.Input>
                            <DateField.Suffix>
                                <DatePicker.Trigger ref={field.ref}>
                                    <DatePicker.TriggerIndicator />
                                </DatePicker.Trigger>
                            </DateField.Suffix>
                        </DateField.Group>
                        <FieldError>{fieldState.error?.message}</FieldError>
                        <DatePicker.Popover className="max-w-[calc(100vw-1rem)] overflow-y-auto p-2">
                            <FinanceCalendar aria-label="Entry date" />
                        </DatePicker.Popover>
                    </DatePicker>
                )} />}
            </div>
            {isRecurring && <>
                <Controller name="defaultPaymentStatus" control={control} render={({ field, fieldState }) => (
                    <Select name={field.name} value={field.value} onChange={field.onChange} onBlur={field.onBlur} isRequired isInvalid={fieldState.invalid} isDisabled={isSubmitting}>
                        <Label>Default {kind === "income" ? "receipt" : "payment"} status for each cycle</Label>
                        <Select.Trigger ref={field.ref}><Select.Value /><Select.Indicator /></Select.Trigger>
                        <Select.Popover><ListBox>
                            {(["unpaid", "partial", "paid"] as const).map(status => (
                                <ListBox.Item id={status} key={status} textValue={paymentLabels[status]}>{paymentLabels[status]}<ListBox.ItemIndicator /></ListBox.Item>
                            ))}
                        </ListBox></Select.Popover>
                        <FieldError>{fieldState.error?.message}</FieldError>
                    </Select>
                )} />
                {defaultStatus === "partial" && <Controller name="defaultPartialAmount" control={control} render={({ field, fieldState }) => (
                    <TextField name={field.name} value={field.value} onChange={field.onChange} onBlur={field.onBlur} isRequired isInvalid={fieldState.invalid} isDisabled={isSubmitting}>
                        <Label>Default amount {kind === "income" ? "received" : "paid"} each cycle ({currency})</Label>
                        <Input ref={field.ref} inputMode="decimal" placeholder="e.g. 500.00" />
                        <FieldError>{fieldState.error?.message}</FieldError>
                    </TextField>
                )} />}
                <p className="text-xs leading-relaxed text-gray-500 dark:text-gray-400">New cycle allotments start with this status automatically. {paymentLabels.paid} uses the full allotted amount; {paymentLabels.partial} uses the amount above; {paymentLabels.unpaid} starts at zero. Paid and partial actuals count as soon as allotments are created. Existing cycle statuses are unchanged.</p>
            </>}
            {kind === "expense" && (
                <>
                    <Controller name="budgetGroup" control={control} render={({ field, fieldState }) => (
                        <Select name={field.name} value={field.value} onChange={field.onChange} onBlur={field.onBlur} isRequired isInvalid={fieldState.invalid} className="select-box">
                            <Label>Budget group</Label>
                            <Select.Trigger ref={field.ref}>
                                <Select.Value />
                                <Select.Indicator />
                            </Select.Trigger>
                            <Select.Popover>
                                <ListBox>
                                    {groupOptions.map((group) => (
                                        <ListBox.Item id={group} key={group} textValue={budgetGroupLabels[group]}>
                                            {budgetGroupLabels[group]}{groups.includes(group) ? "" : " (not in current rule)"}
                                            <ListBox.ItemIndicator />
                                        </ListBox.Item>
                                    ))}
                                </ListBox>
                            </Select.Popover>
                            <FieldError>{fieldState.error?.message}</FieldError>
                        </Select>
                    )} />
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Groups follow this workspace's budget rule. Include EMI in Needs; use Debt for additional loan repayments when available. Record savings and investments on the Savings page.
                        Expenses above budget are allowed and highlighted.
                    </p>
                </>
            )}
            {kind === "savings" && <p className="text-sm text-gray-600 dark:text-gray-400">Contributions use the Financial Goals budget. They are counted once and are not duplicated as expenses.</p>}
            {savingsUnavailable && <p role="alert" className="text-danger">The workspace rule does not include Financial Goals. Update the rule before adding savings.</p>}
            <Controller name="notes" control={control} render={({ field, fieldState }) => (
                <TextField name={field.name} value={field.value} onChange={field.onChange} onBlur={field.onBlur} isInvalid={fieldState.invalid}>
                    <Label>Notes (optional)</Label>
                    <TextArea ref={field.ref} placeholder="Add a note" />
                    <FieldError>{fieldState.error?.message}</FieldError>
                </TextField>
            )} />
            <div className="app-form-actions">
                <Button type="button" variant="secondary" onPress={onCancel}>Cancel</Button>
                <Button type="submit" variant="primary" isDisabled={savingsUnavailable || isSubmitting}>{isEditing ? "Save changes" : isRecurring ? "Add recurring item" : kind === "income" ? "Add income" : kind === "savings" ? "Add contribution" : "Add expense"}</Button>
            </div>
        </Form>
    );
}
