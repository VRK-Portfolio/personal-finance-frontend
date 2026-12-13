import { Button, FieldError, Form, Input, Label, ListBox, Select, TextField } from '@heroui/react'
import { useState } from 'react'
import type { RecurringTemplate } from '../../libs/finance-preview'
import { extractApiErrorMessage } from '../../libs/api'
import { getRecurringPaymentSummary, recurringPaymentFormSchema, recurringPaymentLabels } from '../../libs/recurring-payments'
import type { RecurringPaymentStatus } from '../../libs/recurring-payments'

type RecurringPaymentFormProps = {
    template: RecurringTemplate
    paidAmount: number
    currency: string
    isSaving: boolean
    error: Error | null
    onSave: (amount: number) => Promise<void>
    onCancel: () => void
}

export function RecurringPaymentForm({ template, paidAmount, currency, isSaving, error, onSave, onCancel }: RecurringPaymentFormProps) {
    const [status, setStatus] = useState<RecurringPaymentStatus>(() => getRecurringPaymentSummary(template.amount, paidAmount).status)
    const [amountPaid, setAmountPaid] = useState(paidAmount > 0 ? String(paidAmount) : '')
    const [amountError, setAmountError] = useState<string | null>(null)
    const schema = recurringPaymentFormSchema(template.amount, true)
    const parsed = schema.safeParse({ status, amountPaid })
    const preview = parsed.success ? { ...getRecurringPaymentSummary(template.amount, parsed.data), paid: parsed.data } : null
    const labels = recurringPaymentLabels(template.kind)
    const received = template.kind === 'income'
    const money = (amount: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount)

    return (
        <Form className="flex flex-col gap-4" validationBehavior="aria" onSubmit={async event => {
            event.preventDefault()
            if (isSaving) return
            if (!parsed.success) {
                setAmountError(parsed.error.issues[0]?.message ?? 'Enter a valid payment amount.')
                return
            }
            await onSave(parsed.data)
        }}>
            <p className="text-sm text-gray-600 dark:text-gray-400">Allotted maximum: <strong>{money(template.amount)}</strong>. Enter the total actual amount {received ? 'received' : 'paid'} so far, not an additional payment.</p>
            <Select value={status} onChange={value => {
                if (value === 'unpaid' || value === 'partial' || value === 'paid') {
                    setStatus(value)
                    if (value === 'paid' && !(Number(amountPaid) >= template.amount)) setAmountPaid(String(template.amount))
                    setAmountError(null)
                }
            }} isRequired isDisabled={isSaving}>
                <Label>{received ? 'Receipt status' : 'Payment status'}</Label>
                <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                <Select.Popover>
                    <ListBox>
                        {(['unpaid', 'partial', 'paid'] as const).map(value => <ListBox.Item id={value} key={value} textValue={labels[value]}>{labels[value]}<ListBox.ItemIndicator /></ListBox.Item>)}
                    </ListBox>
                </Select.Popover>
            </Select>
            {status !== 'unpaid' && <TextField value={amountPaid} onChange={value => { setAmountPaid(value); setAmountError(null) }} isRequired isInvalid={!!amountError} isDisabled={isSaving}>
                <Label>Total actual amount {received ? 'received' : 'paid'} ({currency})</Label>
                <Input inputMode="decimal" placeholder="e.g. 500.00" autoFocus />
                <FieldError>{amountError}</FieldError>
            </TextField>}
            {preview && <p role="status" className="app-notice">Current status: <strong>{labels[preview.status]}</strong>. After saving: {money(preview.paid)} {received ? 'received' : 'paid'} &middot; {money(preview.remaining)} remaining.{preview.excess > 0 && <> Actual exceeds the allotment by {money(preview.excess)}; the full amount will be recorded.</>}</p>}
            <p className="text-xs leading-relaxed text-gray-500 dark:text-gray-400">Status is saved to this workspace's API. Paid and partial actuals appear in the matching records and count toward totals immediately. Changing to unpaid removes the actual from records and totals. The allotted maximum remains a plan. Authorized members see the same saved status.</p>
            {error && <p role="alert" className="text-danger">Unable to save status: {extractApiErrorMessage(error)}</p>}
            <div className="app-form-actions">
                <Button type="button" variant="secondary" isDisabled={isSaving} onPress={onCancel}>Cancel</Button>
                <Button type="submit" variant="primary" isDisabled={isSaving}>{isSaving ? 'Saving...' : 'Save status'}</Button>
            </div>
        </Form>
    )
}
