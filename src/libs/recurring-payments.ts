import { z } from 'zod'
import type { FinanceEntry, FinanceKind, RecurringTemplate } from './finance-preview'

export type RecurringPaymentStatus = 'unpaid' | 'partial' | 'paid'
export type RecurringPaymentScope = { accountId: string; workspaceId: string; cycleStart: string }

export function recurringPaymentLabels(kind: FinanceKind): Record<RecurringPaymentStatus, string> {
    return kind === 'income'
        ? { unpaid: 'Yet to receive', partial: 'Partially received', paid: 'Received' }
        : { unpaid: 'Yet to pay', partial: 'Partially paid', paid: 'Paid' }
}

const supportedAmount = z.number().finite().nonnegative().max(Number.MAX_SAFE_INTEGER / 100).multipleOf(0.01)
const storedPaymentsSchema = z.record(z.string(), supportedAmount)
export type RecurringPayments = z.infer<typeof storedPaymentsSchema>
const recurringAllotmentSchema = z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    kind: z.enum(['income', 'expense', 'savings']),
    budgetGroup: z.enum(['needs', 'wants', 'savings', 'debt']),
    notes: z.string(),
    allottedAmount: supportedAmount.positive(),
    appliedAmount: supportedAmount.optional(),
})
const storedAllotmentsSchema = z.record(z.string(), recurringAllotmentSchema)
    .refine(allotments => Object.entries(allotments).every(([id, allotment]) => id === allotment.id))
export type RecurringAllotment = z.infer<typeof recurringAllotmentSchema>
export type RecurringAllotments = z.infer<typeof storedAllotmentsSchema>
export type RecurringCycleAllotment = RecurringAllotment & { cycleStart: string; actualAmount: number }

export type RecurringHistoryItem = {
    id: string
    name: string
    kind: FinanceKind
    currentActual: number
    totalActual: number
    totalAllotted: number
    priorOutstanding: number
    outstandingCycles: (RecurringCycleAllotment & { remaining: number })[]
}

export function recurringPaymentStorageKey({ accountId, workspaceId, cycleStart }: RecurringPaymentScope) {
    return `ledger:recurring-payments:v1:${JSON.stringify([accountId, workspaceId, cycleStart])}`
}

export function recurringAllotmentStorageKey(scope: RecurringPaymentScope) {
    return `ledger:recurring-allotments:v1:${JSON.stringify([scope.accountId, scope.workspaceId, scope.cycleStart])}`
}

function readStoredData(storage: Pick<Storage, 'getItem'>, key: string, label: 'payment' | 'allotment'): unknown {
    const raw = storage.getItem(key)
    if (raw === null) return {}
    try {
        return JSON.parse(raw)
    } catch (error) {
        throw new Error(`Local ${label} data is unreadable. Reset local ${label} tracking for this cycle to start again.`, { cause: error })
    }
}

export function readRecurringPayments(storage: Pick<Storage, 'getItem'>, key: string): RecurringPayments {
    const parsed = storedPaymentsSchema.safeParse(readStoredData(storage, key, 'payment'))
    if (!parsed.success) throw new Error('Local payment data is invalid. Reset local tracking for this cycle to start again.')
    return parsed.data
}

export function readRecurringAllotments(storage: Pick<Storage, 'getItem'>, key: string): RecurringAllotments {
    const parsed = storedAllotmentsSchema.safeParse(readStoredData(storage, key, 'allotment'))
    if (!parsed.success) throw new Error('Local allotment data is invalid. Reset local allotments for this cycle to start again.')
    return parsed.data
}

export function readRecurringFinance(storage: Pick<Storage, 'getItem' | 'key' | 'length'>, accountId: string, workspaceId: string): RecurringCycleAllotment[] {
    const prefix = `ledger:recurring-allotments:v1:${JSON.stringify([accountId, workspaceId]).slice(0, -1)},`
    const result: RecurringCycleAllotment[] = []
    for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index)
        if (!key?.startsWith(prefix)) continue
        const parsed = z.tuple([z.literal(accountId), z.literal(workspaceId), z.iso.date()])
            .safeParse(JSON.parse(key.slice('ledger:recurring-allotments:v1:'.length)))
        if (!parsed.success) throw new Error('A local allotment cycle is invalid. Review local tracking on the Recurring page.')
        const cycleStart = parsed.data[2]
        const allotments = readRecurringAllotments(storage, key)
        const payments = readRecurringPayments(storage, recurringPaymentStorageKey({ accountId, workspaceId, cycleStart }))
        for (const allotment of Object.values(allotments)) {
            result.push({ ...allotment, cycleStart, actualAmount: payments[allotment.id] ?? 0 })
        }
    }
    return result
}

export function isAllottedRecurringEntry(entry: FinanceEntry, allotments: RecurringCycleAllotment[]) {
    return allotments.some(allotment => entry.recurringTemplateId === allotment.id && entry.recurringCycleStart === allotment.cycleStart)
}

export function getRecurringFinanceEntries(entries: FinanceEntry[], allotments: RecurringCycleAllotment[]): (FinanceEntry & { localRecurring?: true })[] {
    return [
        ...entries.filter(entry => !isAllottedRecurringEntry(entry, allotments)),
        ...allotments.flatMap(allotment => {
            const amount = getAppliedRecurringAmount(allotment, allotment.actualAmount)
            return amount > 0 ? [{
                id: `local-recurring:${JSON.stringify([allotment.cycleStart, allotment.id])}`,
                name: allotment.name, kind: allotment.kind, amount,
                budgetGroup: allotment.budgetGroup, notes: allotment.notes, date: allotment.cycleStart,
                recurringTemplateId: allotment.id, recurringCycleStart: allotment.cycleStart,
                localRecurring: true as const,
            }] : []
        }),
    ]
}

export function getPendingAllotments(templates: RecurringTemplate[], allotments: RecurringAllotments) {
    return templates.filter(template => template.isActive && allotments[template.id] === undefined)
}

export function createRecurringAllotments(storage: Pick<Storage, 'getItem' | 'setItem'>, key: string, templates: RecurringTemplate[]): RecurringAllotments {
    const allotments = readRecurringAllotments(storage, key)
    for (const template of getPendingAllotments(templates, allotments)) {
        allotments[template.id] = recurringAllotmentSchema.parse({
            id: template.id, name: template.name, kind: template.kind, budgetGroup: template.budgetGroup,
            notes: template.notes, allottedAmount: template.amount,
        })
    }
    storage.setItem(key, JSON.stringify(allotments))
    return allotments
}

export function saveRecurringPayment(storage: Pick<Storage, 'getItem' | 'setItem'>, key: string, templateId: string, amount: number): RecurringPayments {
    const payments = { ...readRecurringPayments(storage, key), [templateId]: supportedAmount.parse(amount) }
    storage.setItem(key, JSON.stringify(payments))
    return payments
}

export function getAppliedRecurringAmount(allotment: Pick<RecurringAllotment, 'allottedAmount' | 'appliedAmount'>, actualAmount: number) {
    return getRecurringPaymentSummary(allotment.allottedAmount, actualAmount).status === 'paid' && allotment.appliedAmount === actualAmount ? actualAmount : 0
}

export function getPaidAllotmentsToApply(allotments: RecurringAllotments, payments: RecurringPayments) {
    return Object.values(allotments).filter(allotment => {
        const actual = payments[allotment.id] ?? 0
        return getRecurringPaymentSummary(allotment.allottedAmount, actual).status === 'paid' && getAppliedRecurringAmount(allotment, actual) !== actual
    })
}

export function applyPaidRecurringAllotments(storage: Pick<Storage, 'getItem' | 'setItem'>, scope: RecurringPaymentScope) {
    const key = recurringAllotmentStorageKey(scope)
    const allotments = readRecurringAllotments(storage, key)
    const payments = readRecurringPayments(storage, recurringPaymentStorageKey(scope))
    const eligible = getPaidAllotmentsToApply(allotments, payments)
    for (const allotment of eligible) {
        allotments[allotment.id] = { ...allotment, appliedAmount: payments[allotment.id] }
    }
    if (eligible.length > 0) storage.setItem(key, JSON.stringify(allotments))
    return { allotments, count: eligible.length }
}

export function getRecurringPaymentSummary(totalAmount: number, paidAmount: number) {
    const totalCents = Math.round(totalAmount * 100)
    const paidCents = Math.round(paidAmount * 100)
    const status: RecurringPaymentStatus = paidCents === 0 ? 'unpaid' : paidCents < totalCents ? 'partial' : 'paid'
    return { status, remaining: Math.max(0, totalCents - paidCents) / 100, excess: Math.max(0, paidCents - totalCents) / 100 }
}

export function recurringPaymentFormSchema(totalAmount: number, allowExcess = false) {
    return z.object({
        status: z.enum(['unpaid', 'partial', 'paid']),
        amountPaid: z.string(),
    }).superRefine(({ status, amountPaid }, ctx) => {
        if (status === 'unpaid' || (status === 'paid' && !allowExcess)) return
        if (!/^\d+(?:\.\d{1,2})?$/.test(amountPaid) || !supportedAmount.safeParse(Number(amountPaid)).success) {
            ctx.addIssue({ code: 'custom', path: ['amountPaid'], message: 'Enter a valid amount with up to 2 decimal places.' })
            return
        }
        const paidCents = Math.round(Number(amountPaid) * 100)
        const totalCents = Math.round(totalAmount * 100)
        if (allowExcess) {
            if (paidCents <= 0 || (status === 'paid' && paidCents < totalCents)) {
                ctx.addIssue({ code: 'custom', path: ['amountPaid'], message: status === 'paid' ? 'A paid amount must be at least the allotted amount. Choose Partial for a smaller amount.' : 'Enter an actual amount greater than zero.' })
            }
        } else if (paidCents <= 0 || paidCents >= totalCents) {
            ctx.addIssue({ code: 'custom', path: ['amountPaid'], message: 'A partial payment must be greater than zero and less than the cycle amount. Choose Paid for the full amount.' })
        }
    }).transform(({ status, amountPaid }) => status === 'unpaid' ? 0 : status === 'paid' && !allowExcess ? totalAmount : Number(amountPaid))
}
