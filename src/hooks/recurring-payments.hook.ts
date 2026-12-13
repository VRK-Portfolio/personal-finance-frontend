import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiResponse } from '../@types/response.type'
import type { WorkspaceType } from '../@types/workspace.type'
import { apiData } from '../libs/api'
import api from '../libs/axios-interceptor'
import type { RecurringAllotments, RecurringCycleAllotment, RecurringHistoryItem, RecurringPaymentScope, RecurringPayments } from '../libs/recurring-payments'
import { canWorkspace } from '../libs/workspace-access'
import { financeEntriesKey } from './finance-preview.hook'

const allotmentUrl = (workspaceId: string) => `/workspace/${workspaceId}/finance/recurring/allotments`
const cycleKey = (scope: RecurringPaymentScope | null) => ['recurring-cycle', scope?.workspaceId, scope?.accountId, scope?.cycleStart]

function requireScope(scope: RecurringPaymentScope | null): RecurringPaymentScope {
    if (!scope) throw new Error('An authenticated account and workspace are required for recurring allotments.')
    return scope
}

function useRecurringCycle(scope: RecurringPaymentScope | null) {
    return useQuery({
        queryKey: cycleKey(scope),
        queryFn: async () => {
            const { workspaceId, cycleStart } = requireScope(scope)
            return apiData((await api.get<Awaited<ApiResponse<RecurringCycleAllotment[]>>>(allotmentUrl(workspaceId), { params: { cycleStart } })).data)
        },
        enabled: scope !== null,
        refetchInterval: 30000,
    })
}

function useRefreshRecurring() {
    const queryClient = useQueryClient()
    return async (scope: RecurringPaymentScope, rows: RecurringCycleAllotment[]) => {
        queryClient.setQueryData(cycleKey(scope), rows)
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: financeEntriesKey(scope.workspaceId) }),
            queryClient.invalidateQueries({ queryKey: ['recurring-finance', scope.workspaceId] }),
            queryClient.invalidateQueries({ queryKey: ['recurring-history', scope.workspaceId] }),
            queryClient.invalidateQueries({ queryKey: ['finance-balance', scope.workspaceId] }),
        ])
    }
}

export function useRecurringHistory(scope: RecurringPaymentScope | null) {
    const query = useQuery({
        queryKey: ['recurring-history', scope?.workspaceId, scope?.accountId, scope?.cycleStart],
        queryFn: async () => {
            const { workspaceId, cycleStart } = requireScope(scope)
            return apiData((await api.get<Awaited<ApiResponse<RecurringHistoryItem[]>>>(`/workspace/${workspaceId}/finance/recurring/history`, { params: { cycleStart } })).data)
        },
        enabled: scope !== null,
        refetchInterval: 30000,
    })
    return { history: scope && !query.error ? query.data : undefined, isLoading: scope !== null && query.isLoading, error: scope ? query.error : null, refetch: query.refetch }
}

export function useRecurringPayments(scope: RecurringPaymentScope | null) {
    const query = useRecurringCycle(scope)
    const refresh = useRefreshRecurring()
    const save = useMutation({
        mutationFn: async ({ scope: target, templateId, amount }: { scope: RecurringPaymentScope; templateId: string; amount: number }) =>
            apiData((await api.patch<Awaited<ApiResponse<RecurringCycleAllotment[]>>>(`${allotmentUrl(target.workspaceId)}/${templateId}`, {
                cycleStart: target.cycleStart, actualAmount: amount,
            })).data),
        onSuccess: (rows, { scope: target }) => refresh(target, rows),
    })
    const payments: RecurringPayments | undefined = query.data && !query.error
        ? Object.fromEntries(query.data.map(row => [row.id, row.actualAmount])) : undefined
    return {
        payments,
        isLoading: query.isLoading,
        error: query.error,
        refetch: query.refetch,
        savePayment: ({ templateId, amount }: { templateId: string; amount: number }) => save.mutateAsync({ scope: requireScope(scope), templateId, amount }),
        isSaving: save.isPending,
        saveError: save.error,
    }
}

export function useRecurringAllotments(scope: RecurringPaymentScope | null) {
    const query = useRecurringCycle(scope)
    const refresh = useRefreshRecurring()
    const create = useMutation({
        mutationFn: async (target: RecurringPaymentScope) =>
            apiData((await api.post<Awaited<ApiResponse<RecurringCycleAllotment[]>>>(allotmentUrl(target.workspaceId), { cycleStart: target.cycleStart })).data),
        onSuccess: (rows, target) => refresh(target, rows),
    })
    const apply = useMutation({
        mutationFn: async (target: RecurringPaymentScope) =>
            apiData((await api.post<Awaited<ApiResponse<{ allotments: RecurringCycleAllotment[]; count: number }>>>(`${allotmentUrl(target.workspaceId)}/apply`, { cycleStart: target.cycleStart })).data),
        onSuccess: ({ allotments }, target) => refresh(target, allotments),
    })
    const allotments: RecurringAllotments | undefined = query.data && !query.error
        ? Object.fromEntries(query.data.map(row => [row.id, row])) : undefined
    return {
        allotments,
        isLoading: query.isLoading,
        error: query.error,
        refetch: query.refetch,
        createAllotments: () => create.mutateAsync(requireScope(scope)),
        applyPaidAllotments: () => apply.mutateAsync(requireScope(scope)),
        isApplying: apply.isPending,
        isSaving: create.isPending || apply.isPending,
    }
}

export function useRecurringFinance(workspace: WorkspaceType) {
    const enabled = canWorkspace(workspace, 'recurring')
    const query = useQuery({
        queryKey: ['recurring-finance', workspace.id, workspace.access],
        queryFn: async () => apiData((await api.get<Awaited<ApiResponse<RecurringCycleAllotment[]>>>(allotmentUrl(workspace.id))).data),
        enabled,
        refetchInterval: 30000,
    })
    return {
        allotments: enabled ? (query.data ?? []).filter(row => canWorkspace(workspace, row.kind)) : [],
        isLoading: enabled && query.isLoading,
        error: enabled ? query.error : null,
        refetch: query.refetch,
    }
}
