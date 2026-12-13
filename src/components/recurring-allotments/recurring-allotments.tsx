import { Button, Chip, Modal, toast } from '@heroui/react'
import { CircleCheck, Plus, Repeat2 } from 'lucide-react'
import { useState } from 'react'
import { budgetGroupLabels, budgetGroups } from '../../@types/budget-group.type'
import type { WorkspaceType } from '../../@types/workspace.type'
import { useProfile } from '../../hooks/profile.hook'
import { useRecurringAllotments, useRecurringHistory, useRecurringPayments } from '../../hooks/recurring-payments.hook'
import { extractApiErrorMessage } from '../../libs/api'
import { displayFinanceDate, financeKindLabels, getFinanceGroups, getWorkspaceCycle } from '../../libs/finance-preview'
import type { FinanceDateRange, RecurringTemplate } from '../../libs/finance-preview'
import { getAppliedRecurringAmount, getPendingAllotments, getRecurringPaymentSummary, recurringPaymentLabels } from '../../libs/recurring-payments'
import { canWorkspace } from '../../libs/workspace-access'
import { getBudgetRule } from '../../pages/app/workspace/budget-rule'
import { RecurringPaymentForm } from '../recurring-payment-form/recurring-payment-form'
import { WorkspaceCycle } from '../workspace-cycle/workspace-cycle'
import { RecurringAllotmentsSkeleton } from '../app/app-loading/app-loading'
import { FinanceCarryForward } from '../finance-carry-forward/finance-carry-forward'

type RecurringAllotmentsProps = {
    workspace: WorkspaceType
    templates: RecurringTemplate[]
    cycle: FinanceDateRange
    onCycleChange: (cycle: FinanceDateRange) => void
}

export function RecurringAllotments({ workspace, templates, cycle, onCycleChange }: RecurringAllotmentsProps) {
    const canCreate = canWorkspace(workspace, 'recurring', 'add')
    const canEdit = canWorkspace(workspace, 'recurring', 'edit')
    const { getProfile: profile, profileError, isPending: profileLoading } = useProfile()
    const scope = profile?.id ? { accountId: profile.id, workspaceId: workspace.id, cycleStart: cycle.start } : null
    const { allotments, createAllotments, isLoading: allotmentsLoading, isSaving: allotmentsSaving, error: allotmentsError, refetch: refetchAllotments } = useRecurringAllotments(scope)
    const { payments, savePayment, isLoading: paymentsLoading, isSaving: paymentsSaving, error: paymentsError, saveError, refetch: refetchPayments } = useRecurringPayments(scope)
    const { history, isLoading: historyLoading, error: historyError, refetch: refetchHistory } = useRecurringHistory(scope)
    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [actualId, setActualId] = useState<string | null>(null)
    const pending = allotments ? getPendingAllotments(templates, allotments) : []
    const planned = allotments ? Object.values(allotments) : []
    const selected = actualId ? allotments?.[actualId] : undefined
    const rule = getBudgetRule(workspace)
    const groups = budgetGroups.filter(group => rule?.data[group] !== undefined)
    const invalid = pending.filter(template => template.kind !== 'income' && !getFinanceGroups(template.kind, groups).includes(template.budgetGroup))
    const currency = workspace.currency ?? 'INR'
    const money = (amount: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount)
    const isBusy = allotmentsSaving || paymentsSaving
    const canConfirm = canCreate && !!allotments && pending.length > 0 && invalid.length === 0 && !isBusy

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <FinanceCarryForward workspace={workspace} dates={cycle} />
            <div className="app-toolbar">
                <WorkspaceCycle cycle={cycle} startDay={workspace.cycleStartDate ?? 1} onChange={next => {
                    setActualId(null)
                    setIsCreateOpen(false)
                    onCycleChange(next)
                }} />
                <p role="note" className="mt-3 text-xs leading-relaxed text-gray-500 dark:text-gray-400"><strong>Saved workspace allotments and actuals.</strong> New allotments use each template's default payment or receipt status automatically. Paid and partial actuals appear immediately in Income, Expenses, or Savings records and totals, dated on the cycle's first day. Only the remaining amount stays planned; unpaid items are not counted. Changes are saved to the API and shared with authorized workspace members.</p>
            </div>
            {(profileLoading || allotmentsLoading || paymentsLoading) && <RecurringAllotmentsSkeleton />}
            {!profileLoading && !profile?.id && <p role="alert" className="text-sm text-danger">Your account profile is required for recurring allotments.{profileError && <> {extractApiErrorMessage(profileError)}</>}</p>}
            {([
                { label: 'allotments' as const, error: allotmentsError, refetch: refetchAllotments },
                { label: 'actuals' as const, error: paymentsError === allotmentsError ? null : paymentsError, refetch: refetchPayments },
            ]).map(({ label, error, refetch }) => error && <div key={label}>
                <p role="alert" className="text-sm text-danger">{label === 'allotments' ? 'Allotments' : 'Actual amounts'} unavailable: {extractApiErrorMessage(error)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onPress={() => void refetch()}>Retry {label}</Button>
                </div>
            </div>)}
            {allotments && <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><h2 className="app-panel-title">Cycle allotments &amp; actuals</h2><p className="app-panel-description">{planned.length} allotted &middot; {pending.length} ready to allot &middot; {templates.filter(template => !template.isActive).length} paused</p></div>
                    {canCreate && <Button variant="primary" isDisabled={!canConfirm} onPress={() => setIsCreateOpen(true)}><Plus size={16} aria-hidden="true" />Create allotments</Button>}
                </div>
                {invalid.length > 0 && <p role="alert" className="text-sm text-amber-800 dark:text-amber-200">Edit or pause templates outside the current budget rule before creating allotments: {invalid.map(template => template.name).join(', ')}.</p>}
                {planned.length === 0 ? <div className="app-empty">
                    <Repeat2 size={24} aria-hidden="true" /><h3 className="app-panel-title">No allotments for this cycle</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Create allotments from active templates with their configured starting statuses. Update individual amounts only when needed.</p>
                    {!canCreate && <p className="text-xs text-gray-500 dark:text-gray-400">Recurring Add permission is required to create allotments.</p>}
                </div> : <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] items-start gap-3" aria-label="Cycle allotments">
                    {planned.map(allotment => {
                        const actual = payments?.[allotment.id] ?? 0
                        const summary = payments ? getRecurringPaymentSummary(allotment.allottedAmount, actual) : null
                        return <li key={allotment.id} className="min-w-0 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                            <h3 className="m-0 break-words text-sm font-semibold">{allotment.name}</h3>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{financeKindLabels[allotment.kind]}{allotment.kind !== 'income' && <> &middot; {budgetGroupLabels[allotment.budgetGroup]}</>}</p>
                            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">Allotted maximum</p>
                            <p className="mt-1 break-words text-xl font-semibold tabular-nums">{money(allotment.allottedAmount)}</p>
                            {summary && <>
                                <Chip className={`mt-3 ${summary.status === 'paid' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : summary.status === 'partial' ? 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{recurringPaymentLabels(allotment.kind)[summary.status]}</Chip>
                                <p className="mt-2 text-xs font-medium text-gray-600 dark:text-gray-400">{actual > 0 ? 'Actual included in records and totals' : 'Plan only - not counted'}{getAppliedRecurringAmount(allotment, actual) > 0 && ' - Paid item confirmed'}</p>
                                <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                                    <div><dt className="text-gray-500 dark:text-gray-400">Actual {allotment.kind === 'income' ? 'received' : 'paid'}</dt><dd className="mt-1 break-words font-semibold tabular-nums">{money(actual)}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-gray-400">Remaining</dt><dd className="mt-1 break-words font-semibold tabular-nums">{money(summary.remaining)}</dd></div>
                                </dl>
                                {summary.excess > 0 && <p role="alert" className="mt-2 text-xs text-amber-800 dark:text-amber-200">Existing actuals exceed the allotment by {money(summary.excess)}. No amount has been erased.</p>}
                                {canEdit && <Button variant="secondary" size="sm" className="mt-3 w-full" aria-label={`Update status for ${allotment.name}`} isDisabled={isBusy} onPress={() => setActualId(allotment.id)}><CircleCheck size={15} aria-hidden="true" />Update status</Button>}
                            </>}
                            <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400">Cycle snapshot. Later template edits, pausing, or deletion do not change this allotment.</p>
                        </li>
                    })}
                </ul>}
            </>}
            <section aria-label="Recurring spending history" className="app-panel">
                <h2 className="app-panel-title">Overall recurring amounts &amp; unpaid history</h2>
                <p className="app-panel-description">Totals through this cycle. Earlier outstanding amounts stay in their original cycles and are never added to new allotments or counted as spending.</p>
                {historyLoading && <p role="status" className="app-notice">Loading recurring history...</p>}
                {historyError && <div className="mt-3">
                    <p role="alert" className="text-sm text-danger">Recurring history unavailable: {extractApiErrorMessage(historyError)}</p>
                    <Button variant="secondary" size="sm" className="mt-2" onPress={() => void refetchHistory()}>Retry history</Button>
                </div>}
                {history?.length === 0 && <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">No recurring history through this cycle.</p>}
                {history && history.length > 0 && <ul aria-label="Recurring history amounts" className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] items-start gap-3">
                    {history.map(item => <li key={item.id} className="min-w-0 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                        <h3 className="break-words text-sm font-semibold">{item.name}</h3>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{financeKindLabels[item.kind]}</p>
                        <dl className="mt-3 space-y-2 text-sm">
                            <div className="flex flex-wrap justify-between gap-2"><dt>This cycle's actual</dt><dd className="font-semibold tabular-nums">{money(item.currentActual)}</dd></div>
                            <div className="flex flex-wrap justify-between gap-2"><dt>Overall actual {item.kind === 'income' ? 'received' : 'paid'}</dt><dd className="font-semibold tabular-nums">{money(item.totalActual)}</dd></div>
                            <div className="flex flex-wrap justify-between gap-2"><dt>Overall allotted</dt><dd className="tabular-nums">{money(item.totalAllotted)}</dd></div>
                            <div className="flex flex-wrap justify-between gap-2"><dt>Earlier outstanding</dt><dd className="font-semibold tabular-nums">{money(item.priorOutstanding)}</dd></div>
                        </dl>
                        {item.outstandingCycles.length > 0 && <details className="mt-3">
                            <summary className="cursor-pointer text-xs font-semibold">Review earlier unpaid / partial cycles</summary>
                            <ul className="mt-2 space-y-3">{item.outstandingCycles.map(previous => <li key={previous.cycleStart} className="text-xs">
                                <p><time dateTime={previous.cycleStart}>{displayFinanceDate(previous.cycleStart)}</time> &middot; {recurringPaymentLabels(previous.kind)[getRecurringPaymentSummary(previous.allottedAmount, previous.actualAmount).status]} &middot; {money(previous.remaining)} outstanding</p>
                                <Button variant="secondary" size="sm" className="mt-1" isDisabled={isBusy} aria-label={`Review ${item.name} cycle ${previous.cycleStart}`} onPress={() => {
                                    setActualId(null)
                                    setIsCreateOpen(false)
                                    onCycleChange(getWorkspaceCycle(Number(previous.cycleStart.slice(8, 10)), 0, new Date(`${previous.cycleStart}T12:00:00`)))
                                }}>Review cycle</Button>
                            </li>)}</ul>
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Use Update status in the original cycle to settle its amount. This changes that cycle's records and recalculates later balances.</p>
                        </details>}
                    </li>)}
                </ul>}
            </section>
            <Modal isOpen={isCreateOpen && canCreate} onOpenChange={setIsCreateOpen}>
                <Modal.Backdrop><Modal.Container size="sm"><Modal.Dialog role="alertdialog">
                    <Modal.Header><Modal.Heading>Create cycle allotments?</Modal.Heading></Modal.Header>
                    <Modal.Body>
                        <p className="text-sm">{displayFinanceDate(cycle.start)} - {displayFinanceDate(cycle.end)}</p>
                        <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">Save snapshots of active templates for this workspace cycle using their default statuses. Paid starts at the full maximum, Partial at its configured amount, and Yet to pay at zero. Positive actual amounts immediately appear in records and totals. Existing allotments and actual amounts remain unchanged. Linked generated records are excluded to avoid counting twice.</p>
                        <ul className="mt-3 divide-y divide-gray-200 dark:divide-gray-800">{pending.map(template => <li key={template.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span>{template.name}<span className="block text-xs text-gray-500 dark:text-gray-400">{recurringPaymentLabels(template.kind)[template.defaultPaymentStatus ?? 'unpaid']}{template.defaultPaymentStatus === 'partial' && <> &middot; {money(template.defaultPartialAmount ?? 0)}</>}</span></span><strong>{money(template.amount)}</strong></li>)}</ul>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" autoFocus isDisabled={isBusy} onPress={() => setIsCreateOpen(false)}>Cancel</Button>
                        <Button variant="primary" isDisabled={!canConfirm} onPress={async () => {
                            if (!canConfirm) return
                            try {
                                await createAllotments()
                                setIsCreateOpen(false)
                                toast.success('Allotments saved. Paid and partial actuals are included in records and totals.')
                            } catch (error) { toast.warning(extractApiErrorMessage(error)) }
                        }}>Confirm allotments</Button>
                    </Modal.Footer>
                </Modal.Dialog></Modal.Container></Modal.Backdrop>
            </Modal>
            <Modal isOpen={canEdit && !!selected && !!payments} onOpenChange={open => { if (!open && !isBusy) setActualId(null) }}>
                <Modal.Backdrop><Modal.Container size="sm"><Modal.Dialog>
                    <Modal.Header className="pr-16"><Modal.Heading>Status: {selected?.name}</Modal.Heading><Modal.CloseTrigger aria-label="Close status form" isDisabled={isBusy} /></Modal.Header>
                    <Modal.Body>
                        <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">{displayFinanceDate(cycle.start)} - {displayFinanceDate(cycle.end)}</p>
                        {selected && payments && <RecurringPaymentForm key={`${selected.id}-${cycle.start}-${payments[selected.id] ?? 0}`}
                            template={{ ...selected, amount: selected.allottedAmount, isActive: true }} paidAmount={payments[selected.id] ?? 0} currency={currency} isSaving={isBusy} error={saveError}
                            onCancel={() => setActualId(null)} onSave={async amount => {
                                if (!canEdit || isBusy) return
                                try {
                                    await savePayment({ templateId: selected.id, amount })
                                    setActualId(null)
                                    toast.success(amount > 0
                                        ? 'Status saved. The actual amount is included in records and totals.'
                                        : 'Status saved. The unpaid allotment remains a plan and is not counted.')
                                } catch (error) { toast.warning(extractApiErrorMessage(error)) }
                            }} />}
                    </Modal.Body>
                </Modal.Dialog></Modal.Container></Modal.Backdrop>
            </Modal>
        </div>
    )
}
