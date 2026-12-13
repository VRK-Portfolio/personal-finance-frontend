import { Button } from '@heroui/react'
import type { WorkspaceType } from '../../@types/workspace.type'
import { useFinanceBalance } from '../../hooks/finance-preview.hook'
import { extractApiErrorMessage } from '../../libs/api'
import type { FinanceDateRange } from '../../libs/finance-preview'
import { displayFinanceDate } from '../../libs/finance-preview'
import { canWorkspace } from '../../libs/workspace-access'

export function FinanceCarryForward({ workspace, dates }: { workspace: WorkspaceType; dates: FinanceDateRange }) {
    const { balance, isLoading, error, refetch } = useFinanceBalance(workspace, dates)
    if (!(['income', 'expense', 'savings'] as const).every(kind => canWorkspace(workspace, kind))) return null
    const money = (amount: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency: workspace.currency ?? 'INR' }).format(amount)
    return <section className="app-panel" aria-label="Carry-forward balance">
        <h2 className="app-panel-title">Opening &amp; closing balance</h2>
        <p className="app-panel-description">{displayFinanceDate(dates.start)} - {displayFinanceDate(dates.end)}</p>
        {isLoading && <p role="status" className="app-notice">Loading carry-forward balance...</p>}
        {error && <div className="mt-3">
            <p role="alert" className="text-sm text-danger">Carry-forward balance unavailable: {extractApiErrorMessage(error)}</p>
            <Button variant="secondary" size="sm" className="mt-2" onPress={() => void refetch()}>Retry balance</Button>
        </div>}
        {balance && <dl className="mt-4 grid gap-4 sm:grid-cols-3">
            {([
                ['Opening balance', balance.openingBalance],
                ['Net movement', balance.netMovement],
                ['Closing balance', balance.closingBalance],
            ] as const).map(([label, amount]) => <div key={label}>
                <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
                <dd className={`mt-1 break-words text-xl font-semibold tabular-nums ${amount < 0 ? 'text-danger' : ''}`}>{money(amount)}</dd>
            </div>)}
        </dl>}
        <p role="note" className="mt-3 text-xs leading-relaxed text-gray-500 dark:text-gray-400">Opening balance carries all earlier recorded income minus expenses and savings, including negative balances. Closing balance adds the selected dates' net movement and carries forward automatically. Historical edits recalculate it. This is a recorded cash-flow balance, not a bank balance or new income; budget targets are unchanged.</p>
    </section>
}
