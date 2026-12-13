import assert from 'node:assert/strict'
import test from 'node:test'
import { applyPaidRecurringAllotments, createRecurringAllotments, getAppliedRecurringAmount, getPaidAllotmentsToApply, getPendingAllotments, getRecurringFinanceEntries, getRecurringPaymentSummary, readRecurringAllotments, readRecurringFinance, readRecurringPayments, recurringAllotmentStorageKey, recurringPaymentFormSchema, recurringPaymentStorageKey, saveRecurringPayment } from './recurring-payments.ts'

function memoryStorage() {
    const entries = new Map()
    return { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value), key: index => [...entries.keys()][index] ?? null, get length() { return entries.size } }
}

test('a 2000 recharge tracks unpaid, partial, and full payment with the correct balance', () => {
    assert.deepEqual(getRecurringPaymentSummary(2000, 0), { status: 'unpaid', remaining: 2000, excess: 0 })
    assert.deepEqual(getRecurringPaymentSummary(2000, 500), { status: 'partial', remaining: 1500, excess: 0 })
    assert.deepEqual(getRecurringPaymentSummary(2000, 2000), { status: 'paid', remaining: 0, excess: 0 })
    assert.equal(recurringPaymentFormSchema(2000).parse({ status: 'paid', amountPaid: '' }), 2000)
    assert.equal(recurringPaymentFormSchema(2000).parse({ status: 'unpaid', amountPaid: '500' }), 0)
})

test('partial payments validate the amount and retain currency precision', () => {
    const schema = recurringPaymentFormSchema(2000)
    assert.equal(schema.parse({ status: 'partial', amountPaid: '500.55' }), 500.55)
    assert.equal(getRecurringPaymentSummary(2000, 500.55).remaining, 1499.45)
    for (const amountPaid of ['', '-1', '0', '2000', '2001', '1.001', 'NaN', 'Infinity', '1e3']) {
        assert.equal(schema.safeParse({ status: 'partial', amountPaid }).success, false, amountPaid)
    }
})

test('cycle actuals accept and retain excess amounts without relaxing template defaults', () => {
    const schema = recurringPaymentFormSchema(2000, true)
    for (const status of ['partial', 'paid']) {
        for (const amountPaid of ['2000', '2500.55']) {
            const actual = schema.parse({ status, amountPaid })
            assert.equal(actual, Number(amountPaid))
            assert.equal(getRecurringPaymentSummary(2000, actual).status, 'paid')
        }
        for (const amountPaid of ['', '-1', '0', '1.001', 'NaN', 'Infinity', '1e3']) {
            assert.equal(schema.safeParse({ status, amountPaid }).success, false, amountPaid)
        }
    }
    assert.equal(schema.parse({ status: 'partial', amountPaid: '500.55' }), 500.55)
    assert.equal(schema.safeParse({ status: 'paid', amountPaid: '500.55' }).success, false)
    assert.equal(schema.parse({ status: 'unpaid', amountPaid: '2500.55' }), 0)
    assert.equal(recurringPaymentFormSchema(2000).safeParse({ status: 'partial', amountPaid: '2500.55' }).success, false)
})

test('local payments survive rereading and are isolated by account, workspace, and cycle', () => {
    const storage = memoryStorage()
    const scope = { accountId: 'account-1', workspaceId: 'workspace-1', cycleStart: '2026-12-01' }
    const key = recurringPaymentStorageKey(scope)
    saveRecurringPayment(storage, key, 'recharge', 500)
    saveRecurringPayment(storage, key, 'rent', 1000)
    assert.deepEqual(readRecurringPayments(storage, key), { recharge: 500, rent: 1000 })
    for (const other of [{ accountId: 'account-2' }, { workspaceId: 'workspace-2' }, { cycleStart: '2027-01-01' }]) {
        assert.deepEqual(readRecurringPayments(storage, recurringPaymentStorageKey({ ...scope, ...other })), {})
    }
    saveRecurringPayment(storage, key, 'recharge', 0)
    assert.equal(readRecurringPayments(storage, key).recharge, 0)
})

test('corrupted or unavailable local storage fails explicitly without overwriting records', () => {
    const storage = memoryStorage()
    for (const raw of ['not json', '{"recharge":-1}', '{"recharge":1.001}', '{"recharge":"500"}']) {
        storage.setItem('cycle', raw)
        assert.throws(() => saveRecurringPayment(storage, 'cycle', 'recharge', 500), /Local payment data/)
        assert.equal(storage.getItem('cycle'), raw)
    }
    const blocked = { getItem: () => null, setItem: () => { throw new Error('Storage is blocked') } }
    assert.throws(() => saveRecurringPayment(blocked, 'cycle', 'recharge', 500), /Storage is blocked/)
})

test('reducing a template amount does not silently erase a previously tracked payment', () => {
    assert.deepEqual(getRecurringPaymentSummary(400, 500), { status: 'paid', remaining: 0, excess: 100 })
})

const recharge = { id: 'recharge', name: 'Mobile recharge', kind: 'expense', budgetGroup: 'needs', amount: 2000, notes: '', isActive: true }

test('creating an allotment never creates or changes actual amounts', () => {
    const storage = memoryStorage()
    const scope = { accountId: 'account-1', workspaceId: 'workspace-1', cycleStart: '2026-12-01' }
    const allotmentKey = recurringAllotmentStorageKey(scope)
    const actualKey = recurringPaymentStorageKey(scope)
    const allotments = createRecurringAllotments(storage, allotmentKey, [recharge, { ...recharge, id: 'paused', isActive: false }])
    assert.equal(allotments.recharge.allottedAmount, 2000)
    assert.equal(allotments.paused, undefined)
    assert.deepEqual(readRecurringPayments(storage, actualKey), {})
    saveRecurringPayment(storage, actualKey, recharge.id, 500)
    assert.equal(getRecurringPaymentSummary(readRecurringAllotments(storage, allotmentKey).recharge.allottedAmount, 500).remaining, 1500)
})

test('cycle snapshots survive template edits, removal, and repeated creation', () => {
    const storage = memoryStorage()
    const scope = { accountId: 'account-1', workspaceId: 'workspace-1', cycleStart: '2026-12-01' }
    const key = recurringAllotmentStorageKey(scope)
    createRecurringAllotments(storage, key, [recharge])
    createRecurringAllotments(storage, key, [{ ...recharge, amount: 3000, name: 'Changed recharge' }])
    assert.deepEqual(readRecurringAllotments(storage, key).recharge, { id: recharge.id, name: recharge.name, kind: recharge.kind, budgetGroup: recharge.budgetGroup, notes: '', allottedAmount: 2000 })
    assert.equal(getPendingAllotments([recharge], readRecurringAllotments(storage, key)).length, 0)
    assert.equal(Object.keys(createRecurringAllotments(storage, key, [])).length, 1)
    const nextKey = recurringAllotmentStorageKey({ ...scope, cycleStart: '2027-01-01' })
    assert.equal(createRecurringAllotments(storage, nextKey, [{ ...recharge, amount: 3000 }]).recharge.allottedAmount, 3000)
})

test('allotments are account/workspace/cycle scoped and preserve existing local payments', () => {
    const storage = memoryStorage()
    const scope = { accountId: 'account-1', workspaceId: 'workspace-1', cycleStart: '2026-12-01' }
    const actualKey = recurringPaymentStorageKey(scope)
    saveRecurringPayment(storage, actualKey, recharge.id, 500)
    createRecurringAllotments(storage, recurringAllotmentStorageKey(scope), [recharge])
    assert.equal(readRecurringPayments(storage, actualKey).recharge, 500)
    for (const other of [{ accountId: 'account-2' }, { workspaceId: 'workspace-2' }, { cycleStart: '2027-01-01' }]) {
        assert.deepEqual(readRecurringAllotments(storage, recurringAllotmentStorageKey({ ...scope, ...other })), {})
    }
})

test('invalid allotments and failed writes do not produce successful local plans', () => {
    const storage = memoryStorage()
    assert.throws(() => createRecurringAllotments(storage, 'cycle', [{ ...recharge, amount: -1 }]))
    assert.equal(storage.getItem('cycle'), null)
    storage.setItem('cycle', '{"recharge":{"allottedAmount":2000}}')
    assert.throws(() => createRecurringAllotments(storage, 'cycle', [recharge]), /Local allotment data/)
    const blocked = { getItem: () => null, setItem: () => { throw new Error('Storage is blocked') } }
    assert.throws(() => createRecurringAllotments(blocked, 'cycle', [recharge]), /Storage is blocked/)
})

test('only submitted fully paid amounts count, while partial and unpaid plans do not, for every finance kind', () => {
    const snapshot = { ...recharge, allottedAmount: 2000, appliedAmount: 2000, cycleStart: '2026-12-01' }
    for (const kind of ['income', 'expense', 'savings']) {
        for (const actualAmount of [0, 500.55, 2000]) {
            const entries = getRecurringFinanceEntries([], [{ ...snapshot, kind, actualAmount }])
            assert.equal(entries.reduce((sum, entry) => sum + entry.amount, 0), actualAmount === 2000 ? 2000 : 0)
            assert.equal(entries.length, actualAmount === 2000 ? 1 : 0)
            if (actualAmount === 2000) {
                assert.equal(entries[0].kind, kind)
                assert.equal(entries[0].date, '2026-12-01')
                assert.equal(entries[0].localRecurring, true)
            }
        }
        assert.deepEqual(getRecurringFinanceEntries([], [{ ...snapshot, kind, appliedAmount: undefined, actualAmount: 2000 }]), [])
    }
})

test('local actuals replace linked generated amounts in totals without mutating API records or doubling payments', () => {
    const generated = { id: 'generated', name: 'Mobile recharge', kind: 'expense', amount: 2000, budgetGroup: 'needs', notes: '', date: '2026-12-01', recurringTemplateId: 'recharge', recurringCycleStart: '2026-12-01' }
    const ordinary = { ...generated, id: 'ordinary', amount: 100, recurringTemplateId: undefined, recurringCycleStart: undefined }
    const previous = { ...generated, id: 'previous', date: '2026-11-01', recurringCycleStart: '2026-11-01' }
    const snapshot = { ...recharge, allottedAmount: 2000, appliedAmount: 2000, cycleStart: '2026-12-01', actualAmount: 2000 }
    const entries = getRecurringFinanceEntries([generated, ordinary, previous], [snapshot])
    assert.equal(entries.reduce((sum, entry) => sum + entry.amount, 0), 4100)
    assert.deepEqual(entries.filter(entry => entry.date === '2026-12-01').map(entry => entry.amount), [100, 2000])
    assert.equal(generated.amount, 2000)
    assert.deepEqual(getRecurringFinanceEntries([generated], [{ ...snapshot, actualAmount: 0 }]), [])
    assert.deepEqual(getRecurringFinanceEntries([generated], []), [generated])
})

test('finance allotments survive rereading across cycles and stay isolated from other accounts and workspaces', () => {
    const storage = memoryStorage()
    const scope = { accountId: 'account-1', workspaceId: 'workspace-1', cycleStart: '2026-12-01' }
    for (const current of [scope, { ...scope, cycleStart: '2027-01-01' }, { ...scope, accountId: 'account-2' }, { ...scope, workspaceId: 'workspace-2' }]) {
        createRecurringAllotments(storage, recurringAllotmentStorageKey(current), [recharge])
    }
    saveRecurringPayment(storage, recurringPaymentStorageKey(scope), recharge.id, 500)
    const finance = readRecurringFinance(storage, scope.accountId, scope.workspaceId)
    assert.deepEqual(finance.map(item => [item.cycleStart, item.allottedAmount, item.actualAmount]), [
        ['2026-12-01', 2000, 500], ['2027-01-01', 2000, 0],
    ])
    assert.equal(readRecurringFinance(storage, 'account-2', scope.workspaceId)[0].actualAmount, 0)
    assert.deepEqual(readRecurringFinance(storage, 'other', scope.workspaceId), [])
})

test('corrupted local finance tracking fails visibly instead of counting the maximum or hiding actuals', () => {
    const storage = memoryStorage()
    const scope = { accountId: 'account-1', workspaceId: 'workspace-1', cycleStart: '2026-12-01' }
    createRecurringAllotments(storage, recurringAllotmentStorageKey(scope), [recharge])
    const key = recurringPaymentStorageKey(scope)
    storage.setItem(key, '{"recharge":"500"}')
    assert.throws(() => readRecurringFinance(storage, scope.accountId, scope.workspaceId), /Local payment data/)
    assert.equal(storage.getItem(key), '{"recharge":"500"}')
    const malformed = memoryStorage()
    malformed.setItem(recurringAllotmentStorageKey({ ...scope, cycleStart: 'not-a-date' }), '{}')
    assert.throws(() => readRecurringFinance(malformed, scope.accountId, scope.workspaceId), /cycle is invalid/)
})

test('submitting applies only fully paid items once, preserving maximums and partial/unpaid status data', () => {
    const storage = memoryStorage()
    const scope = { accountId: 'account-1', workspaceId: 'workspace-1', cycleStart: '2026-12-01' }
    const key = recurringAllotmentStorageKey(scope)
    const actualKey = recurringPaymentStorageKey(scope)
    createRecurringAllotments(storage, key, [recharge, { ...recharge, id: 'partial' }, { ...recharge, id: 'unpaid' }])
    saveRecurringPayment(storage, actualKey, 'recharge', 2000)
    saveRecurringPayment(storage, actualKey, 'partial', 500)
    const before = storage.getItem(actualKey)
    const setItem = storage.setItem
    let writes = 0
    storage.setItem = (key, value) => { setItem(key, value); writes++ }
    const result = applyPaidRecurringAllotments(storage, scope)
    assert.equal(result.count, 1)
    assert.equal(result.allotments.recharge.appliedAmount, 2000)
    assert.equal(result.allotments.recharge.allottedAmount, 2000)
    assert.equal(result.allotments.partial.appliedAmount, undefined)
    assert.equal(result.allotments.unpaid.appliedAmount, undefined)
    assert.equal(storage.getItem(actualKey), before)
    assert.equal(getRecurringFinanceEntries([], readRecurringFinance(storage, scope.accountId, scope.workspaceId))[0].amount, 2000)
    assert.equal(applyPaidRecurringAllotments(storage, scope).count, 0)
    assert.equal(writes, 1)
})

test('status changes stop partial/unpaid deductions and changed fully paid amounts require another update', () => {
    const storage = memoryStorage()
    const scope = { accountId: 'account-1', workspaceId: 'workspace-1', cycleStart: '2026-12-01' }
    const key = recurringAllotmentStorageKey(scope)
    const actualKey = recurringPaymentStorageKey(scope)
    createRecurringAllotments(storage, key, [recharge])
    saveRecurringPayment(storage, actualKey, 'recharge', 2000)
    applyPaidRecurringAllotments(storage, scope)
    const snapshot = readRecurringAllotments(storage, key).recharge
    assert.equal(getAppliedRecurringAmount(snapshot, 500), 0)
    assert.equal(getAppliedRecurringAmount(snapshot, 0), 0)
    assert.equal(getAppliedRecurringAmount(snapshot, 2500), 0)
    saveRecurringPayment(storage, actualKey, 'recharge', 500)
    assert.equal(applyPaidRecurringAllotments(storage, scope).count, 0)
    assert.deepEqual(getRecurringFinanceEntries([], readRecurringFinance(storage, scope.accountId, scope.workspaceId)), [])
    saveRecurringPayment(storage, actualKey, 'recharge', 2000)
    assert.equal(getPaidAllotmentsToApply(readRecurringAllotments(storage, key), readRecurringPayments(storage, actualKey)).length, 0)
    saveRecurringPayment(storage, actualKey, 'recharge', 2500)
    assert.equal(applyPaidRecurringAllotments(storage, scope).count, 1)
    assert.equal(readRecurringAllotments(storage, key).recharge.allottedAmount, 2000)
    assert.equal(getRecurringFinanceEntries([], readRecurringFinance(storage, scope.accountId, scope.workspaceId))[0].amount, 2500)
})

test('submitted amounts survive rereading and are isolated by account, workspace, and cycle', () => {
    const storage = memoryStorage()
    const scope = { accountId: 'account-1', workspaceId: 'workspace-1', cycleStart: '2026-12-01' }
    const scopes = [scope, { ...scope, accountId: 'account-2' }, { ...scope, workspaceId: 'workspace-2' }, { ...scope, cycleStart: '2027-01-01' }]
    for (const current of scopes) {
        createRecurringAllotments(storage, recurringAllotmentStorageKey(current), [recharge])
        saveRecurringPayment(storage, recurringPaymentStorageKey(current), 'recharge', 2000)
    }
    applyPaidRecurringAllotments(storage, scope)
    assert.equal(readRecurringAllotments(storage, recurringAllotmentStorageKey(scope)).recharge.appliedAmount, 2000)
    for (const other of scopes.slice(1)) {
        assert.equal(readRecurringAllotments(storage, recurringAllotmentStorageKey(other)).recharge.appliedAmount, undefined)
    }
})

test('failed submissions preserve stored plans and never report an applied amount', () => {
    const storage = memoryStorage()
    const scope = { accountId: 'account-1', workspaceId: 'workspace-1', cycleStart: '2026-12-01' }
    const key = recurringAllotmentStorageKey(scope)
    const actualKey = recurringPaymentStorageKey(scope)
    createRecurringAllotments(storage, key, [recharge])
    saveRecurringPayment(storage, actualKey, 'recharge', 2000)
    const before = storage.getItem(key)
    const blocked = { getItem: storage.getItem, setItem: () => { throw new Error('Storage is blocked') } }
    assert.throws(() => applyPaidRecurringAllotments(blocked, scope), /Storage is blocked/)
    assert.equal(storage.getItem(key), before)
    storage.setItem(actualKey, '{"recharge":"2000"}')
    assert.throws(() => applyPaidRecurringAllotments(storage, scope), /Local payment data/)
    assert.equal(storage.getItem(key), before)
})

test('carry-forward and recurring history render API amounts, refresh after saves, and surface failures', async () => {
    const { createServer } = await import('vite')
    const React = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query')
    const { MemoryRouter } = await import('react-router')
    const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryOnMount: false, staleTime: Infinity }, mutations: { retry: false } } })
    let api
    let originalAdapter
    try {
        ;({ default: api } = await server.ssrLoadModule('/src/libs/axios-interceptor.ts'))
        originalAdapter = api.defaults.adapter
        const { FinanceCarryForward } = await server.ssrLoadModule('/src/components/finance-carry-forward/finance-carry-forward.tsx')
        const { RecurringAllotments } = await server.ssrLoadModule('/src/components/recurring-allotments/recurring-allotments.tsx')
        const { DashboardFinance } = await server.ssrLoadModule('/src/components/app/dashboard-finance/dashboard-finance.tsx')
        const financeHooks = await server.ssrLoadModule('/src/hooks/finance-preview.hook.ts')
        const recurringHooks = await server.ssrLoadModule('/src/hooks/recurring-payments.hook.ts')
        const workspace = { id: 'carry-forward-workspace', name: 'Carry forward workspace', currency: 'INR', cycleStartDate: 1, budgetRule: '50-30-20', access: { isOwner: true, permissions: {} } }
        const dates = { start: '2027-01-01', end: '2027-01-31' }
        const scope = { accountId: 'carry-forward-account', workspaceId: workspace.id, cycleStart: dates.start }
        const previous = { ...recharge, allottedAmount: 2000, actualAmount: 500.55, cycleStart: '2026-12-01', remaining: 1499.45 }
        const current = { ...recharge, allottedAmount: 2000, actualAmount: 500, cycleStart: dates.start }
        const base = `/workspace/${workspace.id}/finance`
        const balanceKey = ['finance-balance', workspace.id, workspace.access, dates.start, dates.end]
        const historyKey = ['recurring-history', workspace.id, scope.accountId, scope.cycleStart]
        const cycleKey = ['recurring-cycle', workspace.id, scope.accountId, scope.cycleStart]
        const calls = []
        const balance = () => ({ ...dates, openingBalance: -100.05, income: 1000, expenses: current.actualAmount, savings: 0, netMovement: 1000 - current.actualAmount, closingBalance: Math.round((899.95 - current.actualAmount) * 100) / 100 })
        const history = () => [{ id: recharge.id, name: recharge.name, kind: recharge.kind, currentActual: current.actualAmount, totalActual: (Math.round(current.actualAmount * 100) + 50055) / 100, totalAllotted: 4000, priorOutstanding: 1499.45, outstandingCycles: [previous] }]
        api.defaults.adapter = async config => {
            calls.push({ url: config.url, method: config.method, params: config.params })
            let data
            if (config.url === `${base}/balance`) data = balance()
            else if (config.url === `${base}/recurring/history`) data = history()
            else if (config.url === `${base}/recurring/allotments/${recharge.id}`) {
                current.actualAmount = JSON.parse(config.data).actualAmount
                data = [current]
            } else if (config.url === `${base}/entries`) data = [{ ...recharge, amount: 50, date: dates.start }]
            else throw new Error(`Unexpected request: ${config.url}`)
            return { config, status: 200, statusText: 'OK', headers: {}, data: { success: true, data } }
        }
        client.setQueryData(['workspace'], [workspace])
        client.setQueryData(['profile'], { id: scope.accountId, fullName: 'Fixture account' })
        client.setQueryData(cycleKey, [current])
        let payments
        let mutations
        function Probe() {
            financeHooks.useFinanceBalance(workspace, dates)
            recurringHooks.useRecurringHistory(scope)
            payments = recurringHooks.useRecurringPayments(scope)
            mutations = financeHooks.useFinanceMutations(workspace.id)
            return null
        }
        const render = (Component, props = {}) => renderToStaticMarkup(React.createElement(QueryClientProvider, { client }, React.createElement(Component, props)))
        render(Probe)
        const balanceQuery = client.getQueryCache().find({ queryKey: balanceKey, exact: true })
        const historyQuery = client.getQueryCache().find({ queryKey: historyKey, exact: true })
        assert.match(render(FinanceCarryForward, { workspace, dates }), /Loading carry-forward balance/)
        await balanceQuery.fetch()
        await historyQuery.fetch()
        const props = { workspace, templates: [], cycle: dates, onCycleChange: () => {} }
        const markup = render(RecurringAllotments, props)
        const money = amount => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'INR' }).format(amount)
        assert.match(markup, /Recorded balance|Earlier outstanding|Overall actual paid/)
        assert.doesNotMatch(markup, /Opening balance|Opening &amp; closing balance/)
        assert.ok(!markup.includes(money(-100.05)))
        assert.ok(markup.includes(money(399.95)))
        assert.ok(markup.includes(money(1000.55)))
        assert.ok(markup.includes(money(1499.45)))
        assert.match(markup, /Review cycle|Review Mobile recharge cycle 2026-12-01/)
        assert.match(markup, /Allotted maximum[\s\S]*?2,000/)
        assert.deepEqual(calls.find(call => call.url === `${base}/balance`).params, dates)
        assert.deepEqual(calls.find(call => call.url === `${base}/recurring/history`).params, { cycleStart: dates.start })
        client.setQueryData(['selected-workspace'], workspace.id)
        client.setQueryData(['current-workspace-cycle', 1], dates)
        client.setQueryData(['recurring', workspace.id], { templates: [], applications: [] })
        client.setQueryData(['finance-entries', workspace.id, workspace.access], [{ ...current, amount: 500, date: dates.start }])
        function Dashboard() {
            return React.createElement(MemoryRouter, null, React.createElement(DashboardFinance))
        }
        const dashboard = render(Dashboard)
        const hero = dashboard.match(/<section aria-label="Cash flow overview"[\s\S]*?<\/section>/)?.[0]
        assert.ok(hero?.includes(money(399.95)), 'the main recorded balance includes prior activity, not just this cycle net')
        assert.doesNotMatch(dashboard, /Opening balance|Opening &amp; closing balance/)
        client.setQueryData(balanceKey, { ...balance(), openingBalance: 0, closingBalance: 500 })
        const noPriorBalance = render(FinanceCarryForward, { workspace, dates })
        assert.match(noPriorBalance, /Recorded balance/)
        assert.ok(noPriorBalance.includes(money(500)))
        assert.doesNotMatch(noPriorBalance, /Opening balance/)
        assert.match(noPriorBalance, /With no earlier records, carry-forward is zero/)
        await payments.savePayment({ templateId: recharge.id, amount: 2500.55 })
        assert.equal(balanceQuery.state.isInvalidated, true)
        assert.equal(historyQuery.state.isInvalidated, true)
        await balanceQuery.fetch()
        await historyQuery.fetch()
        assert.equal(client.getQueryData(balanceKey).closingBalance, -1600.60)
        assert.ok(render(Dashboard).includes(money(-1600.60)))
        assert.equal(client.getQueryData(historyKey)[0].totalActual, 3001.10)
        await mutations.saveEntry({ name: 'New expense', kind: 'expense', amount: 50, date: dates.start, budgetGroup: 'needs', notes: '' })
        assert.equal(balanceQuery.state.isInvalidated, true)
        for (const query of [balanceQuery, historyQuery]) query.setState({ status: 'error', fetchStatus: 'idle', error: new Error('Carry-forward API unavailable'), errorUpdatedAt: Date.now() })
        const failed = render(RecurringAllotments, props)
        assert.match(failed, /Carry-forward balance unavailable|Recurring history unavailable/)
        assert.match(failed, /Retry balance|Retry history/)
        assert.doesNotMatch(failed, /Overall actual paid|Recorded balance<\/dt>/)
        const failedDashboard = render(Dashboard)
        assert.match(failedDashboard, /Recorded balance unavailable|Retry balance/)
        assert.ok(!failedDashboard.includes(money(-1600.60)), 'failed balance requests must not display stale or zero fallback balances')
        const limited = { ...workspace, access: { isOwner: false, permissions: {} } }
        assert.equal(render(FinanceCarryForward, { workspace: limited, dates }), '')
        assert.equal(client.getQueryCache().find({ queryKey: ['finance-balance', workspace.id, limited.access, dates.start, dates.end], exact: true }).options.enabled, false)
    } finally {
        if (api) api.defaults.adapter = originalAdapter
        client.clear()
        await server.close()
    }
})

test('the default workspace cycle advances automatically across month and year boundaries', async t => {
    const { createServer } = await import('vite')
    const React = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query')
    const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
    const client = new QueryClient()
    try {
        const { useCurrentWorkspaceCycle } = await server.ssrLoadModule('/src/hooks/finance-preview.hook.ts')
        t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 31, 23, 59) })
        let cycle
        function Probe() {
            cycle = useCurrentWorkspaceCycle(1)
            return null
        }
        const render = () => renderToStaticMarkup(React.createElement(QueryClientProvider, { client }, React.createElement(Probe)))
        render()
        assert.deepEqual(cycle, { start: '2026-12-01', end: '2026-12-31' })
        t.mock.timers.setTime(new Date(2027, 0, 1, 0, 1).getTime())
        await client.getQueryCache().find({ queryKey: ['current-workspace-cycle', 1], exact: true }).fetch()
        render()
        assert.deepEqual(cycle, { start: '2027-01-01', end: '2027-01-31' })
        t.mock.timers.setTime(new Date(2027, 1, 1).getTime())
        await client.getQueryCache().find({ queryKey: ['current-workspace-cycle', 1], exact: true }).fetch()
        render()
        assert.deepEqual(cycle, { start: '2027-02-01', end: '2027-02-28' })
    } finally {
        t.mock.timers.reset()
        client.clear()
        await server.close()
    }
})

test('API hooks create server snapshots, save statuses, submit paid items, and refresh canonical finance records', async () => {
    const { createServer } = await import('vite')
    const React = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query')
    const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
    let api
    let originalAdapter
    try {
        ;({ default: api } = await server.ssrLoadModule('/src/libs/axios-interceptor.ts'))
        originalAdapter = api.defaults.adapter
        const hooks = await server.ssrLoadModule('/src/hooks/recurring-payments.hook.ts')
        const { useFinanceEntries, useRecurringPreview } = await server.ssrLoadModule('/src/hooks/finance-preview.hook.ts')
        const scope = { accountId: 'synthetic-account', workspaceId: '10000000-0000-4000-8000-000000000001', cycleStart: '2026-12-01' }
        const workspace = { id: scope.workspaceId, access: { isOwner: true, permissions: {} } }
        const url = `/workspace/${scope.workspaceId}/finance/recurring/allotments`
        const templateUrl = `/workspace/${scope.workspaceId}/finance/recurring`
        let savedTemplate
        const row = { id: '10000000-0000-4000-8000-000000000002', name: 'Recharge', kind: 'expense', budgetGroup: 'needs', notes: '', cycleStart: scope.cycleStart, allottedAmount: 2000, actualAmount: 0 }
        const calls = []
        let created = false
        let failSave = false
        api.defaults.adapter = async config => {
            const body = config.data ? JSON.parse(config.data) : undefined
            calls.push({ method: config.method, url: config.url, body, params: config.params })
            let data
            if (config.url === templateUrl && config.method === 'post') {
                savedTemplate = { ...body, id: row.id }
                data = savedTemplate
            } else if (config.url === `${templateUrl}/${row.id}` && config.method === 'patch') {
                savedTemplate = { ...savedTemplate, ...body }
                data = savedTemplate
            } else if (config.url === templateUrl && config.method === 'get') data = { templates: savedTemplate ? [savedTemplate] : [], applications: [] }
            else if (config.url === url && config.method === 'get') data = created ? [row] : []
            else if (config.url === url && config.method === 'post') {
                created = true
                row.actualAmount = savedTemplate.defaultPaymentStatus === 'partial' ? savedTemplate.defaultPartialAmount : 0
                data = [row]
            }
            else if (config.url === `${url}/${row.id}` && config.method === 'patch') {
                if (failSave) throw new Error('Synthetic API failure')
                row.actualAmount = body.actualAmount
                data = [row]
            } else if (config.url === `${url}/apply` && config.method === 'post') {
                const count = row.actualAmount >= row.allottedAmount && row.appliedAmount !== row.actualAmount ? 1 : 0
                if (count) row.appliedAmount = row.actualAmount
                data = { allotments: [row], count }
            } else if (config.url.endsWith('/finance/entries') && config.method === 'get') {
                data = row.actualAmount > 0
                    ? [{ id: 'server-record', name: row.name, kind: row.kind, amount: row.actualAmount, date: row.cycleStart, budgetGroup: row.budgetGroup, notes: '', isRecurringAllotment: true, recurringStatus: row.actualAmount >= row.allottedAmount ? 'paid' : 'partial', recurringAllottedAmount: row.allottedAmount }] : []
            } else if (config.url === '/workspace/get-all-workspace-by-id') data = [workspace]
            else throw new Error(`Unexpected request: ${config.method} ${config.url}`)
            return { config, status: 200, statusText: 'OK', headers: {}, data: { success: true, data: structuredClone(data) } }
        }
        client.setQueryData(['workspace'], [workspace])
        let allotments
        let payments
        let records
        let templates
        function Probe() {
            allotments = hooks.useRecurringAllotments(scope)
            payments = hooks.useRecurringPayments(scope)
            records = useFinanceEntries(scope.workspaceId)
            templates = useRecurringPreview(scope.workspaceId)
            return null
        }
        const render = () => renderToStaticMarkup(React.createElement(QueryClientProvider, { client }, React.createElement(Probe)))
        render()
        await client.getQueryCache().getAll().find(query => query.queryKey[0] === 'recurring-cycle').fetch()
        const templateInput = { name: row.name, kind: row.kind, amount: row.allottedAmount, budgetGroup: row.budgetGroup, notes: '', isActive: true, defaultPaymentStatus: 'partial', defaultPartialAmount: 500.55 }
        await templates.saveTemplate(templateInput)
        await client.getQueryCache().getAll().find(query => query.queryKey[0] === 'recurring').fetch()
        render()
        assert.equal(templates.recurring.templates[0].defaultPartialAmount, 500.55)
        assert.deepEqual(calls.find(call => call.url === templateUrl && call.method === 'post').body, templateInput)
        await allotments.createAllotments()
        render()
        assert.equal(allotments.allotments[row.id].allottedAmount, 2000)
        assert.equal(payments.payments[row.id], 500.55)
        await client.getQueryCache().getAll().find(query => query.queryKey[0] === 'finance-entries').fetch()
        render()
        assert.deepEqual(records.entries.map(entry => [entry.amount, entry.recurringStatus, entry.recurringAllottedAmount]), [[500.55, 'partial', 2000]])
        await payments.savePayment({ templateId: row.id, amount: 500 })
        render()
        assert.equal(payments.payments[row.id], 500)
        assert.equal((await allotments.applyPaidAllotments()).count, 0)
        await payments.savePayment({ templateId: row.id, amount: 2000 })
        await client.getQueryCache().getAll().find(query => query.queryKey[0] === 'finance-entries').fetch()
        render()
        assert.deepEqual(records.entries.map(entry => [entry.amount, entry.recurringStatus]), [[2000, 'paid']])
        assert.equal((await allotments.applyPaidAllotments()).count, 1)
        assert.equal((await allotments.applyPaidAllotments()).count, 0)
        await client.getQueryCache().getAll().find(query => query.queryKey[0] === 'finance-entries').fetch()
        render()
        assert.deepEqual(records.entries.map(entry => [entry.id, entry.amount, entry.isRecurringAllotment]), [['server-record', 2000, true]])
        const excess = recurringPaymentFormSchema(2000, true).parse({ status: 'partial', amountPaid: '2500.55' })
        await payments.savePayment({ templateId: row.id, amount: excess })
        await client.getQueryCache().getAll().find(query => query.queryKey[0] === 'finance-entries').fetch()
        render()
        assert.equal(payments.payments[row.id], 2500.55)
        assert.equal(allotments.allotments[row.id].allottedAmount, 2000)
        assert.deepEqual(records.entries.map(entry => [entry.amount, entry.recurringStatus]), [[2500.55, 'paid']])
        assert.deepEqual(calls.find(call => call.method === 'patch' && call.body.actualAmount === excess).body, { cycleStart: scope.cycleStart, actualAmount: 2500.55 })
        failSave = true
        await assert.rejects(payments.savePayment({ templateId: row.id, amount: 0 }), /Synthetic API failure/)
        render()
        assert.equal(payments.payments[row.id], 2500.55)
        await templates.saveTemplate({ ...templateInput, id: row.id, defaultPaymentStatus: 'paid', defaultPartialAmount: 0 })
        assert.deepEqual(calls.find(call => call.url === `${templateUrl}/${row.id}`).body, { ...templateInput, defaultPaymentStatus: 'paid', defaultPartialAmount: 0 })
        assert.deepEqual(calls.find(call => call.url === url && call.method === 'post').body, { cycleStart: scope.cycleStart })
        assert.deepEqual(calls.find(call => call.method === 'patch').body, { cycleStart: scope.cycleStart, actualAmount: 500 })
        assert.deepEqual(calls.find(call => call.url === `${url}/apply`).body, { cycleStart: scope.cycleStart })
        assert.deepEqual(calls.find(call => call.url === url && call.method === 'get').params, { cycleStart: scope.cycleStart })
    } finally {
        if (api) api.defaults.adapter = originalAdapter
        client.clear()
        await server.close()
    }
})

test('cycle status previews show current status and keep excess actuals editable with saving enabled', async () => {
    const { createServer } = await import('vite')
    const React = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
    try {
        const { RecurringPaymentForm } = await server.ssrLoadModule('/src/components/recurring-payment-form/recurring-payment-form.tsx')
        const money = amount => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'INR' }).format(amount)
        for (const kind of ['income', 'expense', 'savings']) {
            for (const paidAmount of [0, 500.55, 2000, 2500.55]) {
                const markup = renderToStaticMarkup(React.createElement(RecurringPaymentForm, {
                    template: { ...recharge, kind }, paidAmount, currency: 'INR', isSaving: false, error: null,
                    onSave: async () => {}, onCancel: () => {},
                }))
                const preview = markup.match(/<p role="status"[\s\S]*?<\/p>/)?.[0]
                const status = getRecurringPaymentSummary(2000, paidAmount).status
                const labels = kind === 'income'
                    ? { unpaid: 'Yet to receive', partial: 'Partially received', paid: 'Received' }
                    : { unpaid: 'Yet to pay', partial: 'Partially paid', paid: 'Paid' }
                assert.ok(preview?.includes(`Current status: <strong>${labels[status]}</strong>`))
                assert.ok(preview.includes(money(paidAmount)))
                const saveButton = markup.match(/<button[^>]*type="submit"[\s\S]*?<\/button>/)?.[0]
                assert.ok(saveButton?.includes('Save status'))
                assert.doesNotMatch(saveButton, /disabled|aria-disabled="true"/)
                if (paidAmount > 0) assert.ok(markup.includes(`value="${paidAmount}"`))
                if (paidAmount > 2000) {
                    assert.ok(preview.includes(money(500.55)))
                    assert.ok(preview.includes('the full amount will be recorded'))
                }
            }
        }
    } finally {
        await server.close()
    }
})

test('recurring creation and edit forms expose cycle defaults without changing ordinary finance forms', async () => {
    const { createServer } = await import('vite')
    const React = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
    try {
        const { FinanceEntryForm } = await server.ssrLoadModule('/src/components/finance-entry-form/finance-entry-form.tsx')
        const props = {
            kind: 'expense', initialValues: { name: 'Recharge', amount: '2000', date: '2026-12-12', budgetGroup: 'needs', notes: '' },
            groups: ['needs', 'wants', 'savings'], currency: 'INR', isEditing: false, isRecurring: true,
            onSave: async () => {}, onCancel: () => {},
        }
        const render = extra => renderToStaticMarkup(React.createElement(FinanceEntryForm, { ...props, ...extra }))
        const partial = render({ isEditing: true, recurringDefaults: { defaultPaymentStatus: 'partial', defaultPartialAmount: 500.55 } })
        assert.match(partial, /Default payment status for each cycle/)
        assert.match(partial, /Default amount paid each cycle/)
        assert.match(partial, /name="defaultPartialAmount"/)
        assert.match(partial, /value="500.55"/)
        for (const defaultPaymentStatus of ['paid', 'unpaid']) {
            const markup = render({ recurringDefaults: { defaultPaymentStatus, defaultPartialAmount: 0 } })
            assert.match(markup, /Default payment status for each cycle/)
            assert.doesNotMatch(markup, /name="defaultPartialAmount"/)
        }
        assert.match(render({ kind: 'income' }), /Default receipt status for each cycle/)
        assert.doesNotMatch(render({ isRecurring: false }), /Default payment status for each cycle|name="defaultPartialAmount"/)
    } finally {
        await server.close()
    }
})

test('all finance pages show paid and partial recurring actuals once in records and totals, keeping unpaid plans separate', async () => {
    const { createServer } = await import('vite')
    const React = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query')
    const { MemoryRouter } = await import('react-router')
    const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
    try {
        const pages = await server.ssrLoadModule('/src/pages/app/finance/Finance.tsx')
        const { getWorkspaceCycle } = await server.ssrLoadModule('/src/libs/finance-preview.ts')
        const cycle = getWorkspaceCycle(1)
        const workspace = { id: 'synthetic-finance-workspace', name: 'Synthetic workspace', currency: 'INR', cycleStartDate: 1, incomePerMonth: 10000, budgetRule: '50-30-20', access: { isOwner: true, permissions: {} } }
        const records = ['income', 'expense', 'savings'].flatMap(kind => ['paid', 'partial'].map(recurringStatus => ({
            id: `${kind}-${recurringStatus}-record`, name: `${kind} ${recurringStatus} fixture`, kind,
            amount: recurringStatus === 'paid' ? 2000 : 500.55, date: cycle.start,
            budgetGroup: kind === 'savings' ? 'savings' : 'needs', notes: '', recurringTemplateId: `${kind}-${recurringStatus}`,
            isRecurringAllotment: true, recurringStatus, recurringAllottedAmount: 2000,
        })))
        const allotments = [
            ...records.map(record => ({ ...record, id: record.recurringTemplateId, cycleStart: cycle.start, allottedAmount: 2000, actualAmount: record.amount })),
            ...['income', 'expense', 'savings'].map(kind => ({
                id: `${kind}-unpaid`, name: `${kind} unpaid fixture`, kind, cycleStart: cycle.start,
                allottedAmount: 2000, actualAmount: 0, budgetGroup: kind === 'savings' ? 'savings' : 'needs', notes: '',
            })),
        ]
        const money = amount => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'INR' }).format(amount)
        for (const [kind, Component, label, partialLabel] of [
            ['income', pages.Income, 'Income received', 'Partially received'],
            ['expense', pages.Expenses, 'Expenses recorded', 'Partially paid'],
            ['savings', pages.Savings, 'Savings contributed', 'Partially paid'],
        ]) {
            const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
            try {
                client.setQueryData(['workspace'], [workspace])
                client.setQueryData(['selected-workspace'], workspace.id)
                client.setQueryData(['finance-entries', workspace.id, workspace.access], records)
                client.setQueryData(['recurring-finance', workspace.id, workspace.access], allotments)
                const markup = renderToStaticMarkup(React.createElement(QueryClientProvider, { client },
                    React.createElement(MemoryRouter, { initialEntries: [`/app/${kind === 'expense' ? 'expenses' : kind}`] }, React.createElement(Component))))
                const rows = [...markup.matchAll(/<li class="app-list-row[^"]*"[\s\S]*?<\/li>/g)].map(match => match[0])
                assert.equal(rows.length, 2, `${kind} should have exactly two actual records`)
                const partial = rows.find(row => row.includes(`${kind} partial fixture`))
                assert.ok(partial.includes(partialLabel))
                assert.ok(partial.includes(money(500.55)))
                assert.ok(partial.includes(money(2000)))
                assert.ok(partial.includes(money(1499.45)))
                assert.doesNotMatch(partial, /aria-label="(?:Edit|Delete)/)
                assert.equal(markup.split(`${kind} paid fixture`).length - 1, 1)
                assert.equal(markup.split(`${kind} partial fixture`).length - 1, 1)
                assert.equal(markup.split(`${kind} unpaid fixture`).length - 1, 1)
                const stat = markup.match(new RegExp(`<section class="app-stat" aria-label="${label}"[\\s\\S]*?</section>`))?.[0]
                assert.ok(stat?.includes(money(2500.55)), `${kind} should count only actual amounts`)
            } finally {
                client.clear()
            }
        }
    } finally {
        await server.close()
    }
})
