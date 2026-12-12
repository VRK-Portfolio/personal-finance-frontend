import assert from 'node:assert/strict'
import test from 'node:test'

test('API screens shimmer only while initial data is pending and preserve settled states', async (t) => {
    const { createServer } = await import('vite')
    const React = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query')
    const { MemoryRouter } = await import('react-router')
    const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
    try {
        const [loading, dashboard, finance, recurring, workspacePage, members, profilePage, cycles] = await Promise.all([
            server.ssrLoadModule('/src/components/app/app-loading/app-loading.tsx'),
            server.ssrLoadModule('/src/components/app/dashboard-finance/dashboard-finance.tsx'),
            server.ssrLoadModule('/src/pages/app/finance/Finance.tsx'),
            server.ssrLoadModule('/src/pages/app/recurring/Recurring.tsx'),
            server.ssrLoadModule('/src/pages/app/workspace/Workspace.tsx'),
            server.ssrLoadModule('/src/pages/app/members/Members.tsx'),
            server.ssrLoadModule('/src/pages/app/profile/Profile.tsx'),
            server.ssrLoadModule('/src/libs/finance-preview.ts'),
        ])
        const workspace = {
            id: 'loading-workspace-fixture', name: 'Loading workspace fixture', currency: 'INR',
            cycleStartDate: 1, incomePerMonth: 10000, budgetRule: '50-30-20',
            essentialExpenseTargetPerMonth: 5000, discretionaryExpenseTargetPerMonth: 3000,
            savingsContributionPerMonth: 2000, totalLiabilities: 0, havingLiabilities: false,
            debtPartialPayment: 0, customBudgetPercentages: null,
            access: { isOwner: true, permissions: {} },
        }
        const profile = { id: 'loading-profile-fixture', fullName: 'Loading profile fixture', email: 'fixture@example.invalid' }
        const cycle = cycles.getWorkspaceCycle(1)
        const financeKey = ['finance-entries', workspace.id, workspace.access]
        const templateKey = ['recurring', workspace.id]
        const memberKey = ['workspace-members', workspace.id]
        const cycleKey = ['recurring-cycle', workspace.id, profile.id, cycle.start]
        const cases = [
            ['dashboard', dashboard.DashboardFinance, 'dashboard', financeKey],
            ['income', finance.Income, 'finance', financeKey],
            ['expenses', finance.Expenses, 'finance', financeKey],
            ['savings', finance.Savings, 'finance', financeKey],
            ['recurring', recurring.Recurring, 'recurring', templateKey],
            ['workspaces', workspacePage.default, 'workspace', ['workspace']],
            ['members', members.Members, 'members', memberKey],
            ['profile', profilePage.Profile, 'profile', ['profile']],
        ]
        const createClient = () => new QueryClient({
            defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity, retry: false, retryOnMount: false } },
        })
        const render = (client, Component, path, props = {}) => renderToStaticMarkup(
            React.createElement(QueryClientProvider, { client },
                React.createElement(MemoryRouter, { initialEntries: [`/app/${path}`] },
                    React.createElement(Component, props))))
        const seed = (client) => {
            for (const [key, data] of [
                [['workspace'], [workspace]], [['selected-workspace'], workspace.id], [['profile'], profile],
                [financeKey, []], [templateKey, { templates: [], applications: [] }],
                [['recurring-finance', workspace.id, workspace.access], []], [cycleKey, []],
                [memberKey, { owner: profile, members: [] }],
            ]) client.setQueryData(key, data)
        }
        const fail = (client, key) => client.getQueryCache().find({ queryKey: key, exact: true })
            .setState({ status: 'error', fetchStatus: 'idle', data: undefined, error: new Error('Fixture API unavailable'), errorUpdatedAt: Date.now() })

        for (const [path, Component, variant, dataKey] of cases) {
            await t.test(`${path}: initial load, empty success, cached refresh, and error`, async () => {
                const client = createClient()
                try {
                    const initial = render(client, Component, path)
                    assert.ok(initial.includes(`data-skeleton-page="${variant}"`))
                    assert.match(initial, /skeleton--shimmer/)
                    assert.equal((initial.match(/role="status"/g) ?? []).length, 1)
                    assert.match(initial, /aria-busy="true"/)
                    assert.doesNotMatch(initial, /<button|<input|<select/)

                    seed(client)
                    const loaded = render(client, Component, path)
                    assert.doesNotMatch(loaded, /data-skeleton-page|skeleton--shimmer/)
                    assert.match(loaded, /<h1/)
                    const query = client.getQueryCache().find({ queryKey: dataKey, exact: true })
                    const data = query.state.data
                    let release
                    const pending = new Promise(resolve => { release = resolve })
                    const refresh = query.fetch({ ...query.options, queryFn: () => pending })
                    try {
                        assert.equal(query.state.fetchStatus, 'fetching')
                        assert.doesNotMatch(render(client, Component, path), /data-skeleton-page|skeleton--shimmer/)
                    } finally {
                        release(data)
                        await refresh
                    }

                    fail(client, dataKey)
                    const error = render(client, Component, path)
                    assert.match(error, /role="alert"/)
                    assert.match(error, /Fixture API unavailable/)
                    assert.doesNotMatch(error, /data-skeleton-page|skeleton--shimmer/)
                } finally {
                    client.clear()
                }
            })
        }

        await t.test('loaded workspace with an independent page request still shows its matching skeleton', () => {
            for (const [path, Component, variant, dataKey] of cases.filter(([, , , key]) => !['workspace', 'profile'].includes(key[0]))) {
                const client = createClient()
                try {
                    seed(client)
                    client.removeQueries({ queryKey: dataKey, exact: true })
                    assert.ok(render(client, Component, path).includes(`data-skeleton-page="${variant}"`))
                } finally {
                    client.clear()
                }
            }
        })

        await t.test('recurring cycle shimmers its cards, retaining cycle controls and explicit errors', async () => {
            const { RecurringAllotments } = await server.ssrLoadModule('/src/components/recurring-allotments/recurring-allotments.tsx')
            const client = createClient()
            try {
                seed(client)
                client.removeQueries({ queryKey: cycleKey, exact: true })
                const props = { workspace, templates: [], cycle, onCycleChange: () => {} }
                const initial = render(client, RecurringAllotments, 'recurring', props)
                assert.match(initial, /data-skeleton-section="recurring-allotments"/)
                assert.match(initial, /Saved workspace allotments and actuals/)
                assert.doesNotMatch(initial, /data-skeleton-page/)
                client.setQueryData(cycleKey, [])
                const loaded = render(client, RecurringAllotments, 'recurring', props)
                assert.match(loaded, /No allotments for this cycle/)
                assert.doesNotMatch(loaded, /skeleton--shimmer/)
                fail(client, cycleKey)
                const error = render(client, RecurringAllotments, 'recurring', props)
                assert.match(error, /Fixture API unavailable/)
                assert.match(error, /Retry allotments/)
                assert.doesNotMatch(error, /skeleton--shimmer/)
            } finally {
                client.clear()
            }
        })

        await t.test('initial app shell uses the current route shape without focusable fake navigation', () => {
            const client = createClient()
            try {
                for (const [path, , variant] of cases) {
                    const markup = render(client, loading.AppLoadingLayout, path)
                    assert.ok(markup.includes(`data-skeleton-page="${variant}"`))
                    assert.match(markup, /pg-app-sidebar/)
                    assert.doesNotMatch(markup, /<button|<a\s|<input/)
                }
            } finally {
                client.clear()
            }
        })
    } finally {
        await server.close()
    }
})
