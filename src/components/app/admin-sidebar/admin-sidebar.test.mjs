import assert from 'node:assert/strict'
import test from 'node:test'

test('sidebar supports accessible expanded and compact navigation without exposing forbidden routes', async () => {
    const { createServer } = await import('vite')
    const React = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query')
    const { MemoryRouter } = await import('react-router')
    const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
    try {
        const { default: AdminSidebar } = await server.ssrLoadModule('/src/components/app/admin-sidebar/admin-sidebar.tsx')
        const { emptyPermissions } = await server.ssrLoadModule('/src/libs/workspace-access.ts')
        const permissions = emptyPermissions()
        permissions.income.view = true
        permissions.workspace.view = true
        for (const isOwner of [true, false]) {
            for (const isCollapsed of [false, true]) {
                const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
                try {
                    const workspace = { id: 'sidebar-fixture', name: 'Sidebar fixture', access: { isOwner, permissions } }
                    client.setQueryData(['workspace'], [workspace])
                    client.setQueryData(['selected-workspace'], workspace.id)
                    const markup = renderToStaticMarkup(React.createElement(QueryClientProvider, { client },
                        React.createElement(MemoryRouter, { initialEntries: ['/app/income'] },
                            React.createElement(AdminSidebar, { isCollapsed, onToggle: () => {} }))))
                    assert.ok(markup.includes(`aria-label="${isCollapsed ? 'Expand' : 'Collapse'} sidebar"`))
                    assert.ok(markup.includes(`aria-expanded="${!isCollapsed}"`))
                    assert.ok(markup.includes('aria-controls="finance-sidebar-navigation"'))
                    assert.ok(markup.includes('id="finance-sidebar-navigation"'))
                    const income = markup.match(/<a[^>]*href="\/app\/income"[^>]*>[\s\S]*?<\/a>/)?.[0]
                    assert.ok(income?.includes('aria-current="page"'))
                    if (isCollapsed) {
                        assert.ok(income.includes('title="Income"'))
                        assert.ok(income.includes('<span class="sr-only">Income</span>'))
                        assert.doesNotMatch(markup, /My Finance/)
                    } else {
                        assert.ok(income.includes('<span>Income</span>'))
                        assert.match(markup, /My Finance/)
                    }
                    for (const route of ['dashboard', 'income', 'workspaces', 'salary']) {
                        assert.ok(markup.includes(`href="/app/${route}"`))
                    }
                    for (const route of ['expenses', 'savings', 'recurring', 'members']) {
                        assert.equal(markup.includes(`href="/app/${route}"`), isOwner)
                    }
                } finally {
                    client.clear()
                }
            }
        }
    } finally {
        await server.close()
    }
})
