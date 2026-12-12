import { Chip } from '@heroui/react'
import { Link } from 'react-router'
import { budgetGroupLabels } from '../../@types/budget-group.type'
import type { FinanceDateRange, FinanceKind } from '../../libs/finance-preview'
import { displayFinanceDate } from '../../libs/finance-preview'
import type { RecurringCycleAllotment } from '../../libs/recurring-payments'
import { getRecurringPaymentSummary, recurringPaymentLabels } from '../../libs/recurring-payments'

export function RecurringFinance({ allotments, kind, dates, currency }: {
    allotments: RecurringCycleAllotment[]
    kind: FinanceKind
    dates: FinanceDateRange
    currency: string
}) {
    const items = allotments.filter(item => item.kind === kind && item.actualAmount === 0 && item.cycleStart >= dates.start && item.cycleStart <= dates.end)
        .sort((a, b) => b.cycleStart.localeCompare(a.cycleStart) || a.name.localeCompare(b.name))
    const money = (amount: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount)
    const received = kind === 'income'
    return <section aria-label="Recurring allotments" className="app-panel flex flex-col gap-4">
        <div className="app-panel-header">
            <div>
                <p className="app-eyebrow">Recurring plan</p>
                <h2 className="app-panel-title">{received ? 'Unreceived' : 'Unpaid'} recurring allotments</h2>
                <p className="app-panel-description">Allotted maximums are planned limits, not {received ? 'received income' : 'deductions'}. Paid and partial actuals appear in the records below and count immediately.</p>
            </div>
            <Link to="/app/recurring" className="button button--sm button--secondary">Manage recurring</Link>
        </div>
        <p role="note" className="text-xs leading-relaxed text-gray-500 dark:text-gray-400">Unpaid items remain plans and do not count toward totals. Saving a paid or partial status creates a read-only recurring actual in the matching records list, dated on the cycle's first day. The API excludes linked generated records to avoid counting twice.</p>
        {items.length === 0 ? <p className="text-sm text-gray-500 dark:text-gray-400">No unpaid recurring allotments with a cycle start in the selected dates.</p> :
            <ul aria-label="Recurring allotment amounts" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
                {items.map(item => {
                    const summary = getRecurringPaymentSummary(item.allottedAmount, item.actualAmount)
                    return <li key={`${item.cycleStart}-${item.id}`} className="min-w-0 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                        <h3 className="break-words text-sm font-semibold">{item.name}</h3>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400"><time dateTime={item.cycleStart}>{displayFinanceDate(item.cycleStart)}</time>{!received && <> &middot; {budgetGroupLabels[item.budgetGroup]}</>}</p>
                        <Chip className={`mt-3 ${summary.status === 'paid' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : summary.status === 'partial' ? 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{recurringPaymentLabels(kind)[summary.status]}</Chip>
                        <dl className="mt-3 space-y-2 text-sm">
                            <div className="flex flex-wrap justify-between gap-2"><dt>Allotted maximum</dt><dd className="break-words font-semibold tabular-nums">{money(item.allottedAmount)}</dd></div>
                            <div className="flex flex-wrap justify-between gap-2"><dt>Actual {received ? 'received' : 'paid'}</dt><dd className="break-words font-semibold tabular-nums">{money(item.actualAmount)}</dd></div>
                            <div className="flex flex-wrap justify-between gap-2"><dt>Included in totals</dt><dd className="break-words font-semibold tabular-nums">{money(item.actualAmount)}</dd></div>
                            <div className="flex flex-wrap justify-between gap-2"><dt>Yet to {received ? 'receive' : 'pay'}</dt><dd className="break-words tabular-nums">{money(summary.remaining)}</dd></div>
                        </dl>
                        <p className="mt-3 text-xs font-medium text-gray-600 dark:text-gray-400">Plan only - not counted in totals</p>
                        {summary.excess > 0 && <p role="alert" className="mt-3 text-xs text-amber-800 dark:text-amber-200">Actuals exceed the allotted maximum by {money(summary.excess)}. The full actual amount is retained.</p>}
                    </li>
                })}
            </ul>}
    </section>
}
