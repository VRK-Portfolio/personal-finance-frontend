import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse } from "../@types/response.type";
import api from "../libs/axios-interceptor";
import { apiData } from "../libs/api";
import type { FinanceBalance, FinanceDateRange, FinanceEntry, RecurringPreview, RecurringTemplate } from "../libs/finance-preview";
import type { WorkspaceType } from "../@types/workspace.type";
import { canWorkspace } from "../libs/workspace-access";
import { getWorkspaceCycle } from "../libs/finance-preview";
import { useWorkspace } from "./workspace.hook";

export const financeEntriesKey = (workspaceId: string) => ["finance-entries", workspaceId];
const recurringKey = (workspaceId: string) => ["recurring", workspaceId];
const financeUrl = (workspaceId: string) => `/workspace/${workspaceId}/finance`;

type EntryInput = Pick<FinanceEntry, "name" | "kind" | "amount" | "date" | "budgetGroup" | "notes"> & { id?: string };
type TemplateInput = Omit<RecurringTemplate, "id"> & { id?: string };

export function useCurrentWorkspaceCycle(startDay: number) {
    return useQuery({
        queryKey: ["current-workspace-cycle", startDay],
        queryFn: () => getWorkspaceCycle(startDay),
        initialData: () => getWorkspaceCycle(startDay),
        refetchInterval: 30000,
        staleTime: 0,
    }).data;
}

export function useFinanceEntries(workspaceId: string) {
    const { workspaceData } = useWorkspace();
    const access = workspaceData?.find((workspace) => workspace.id === workspaceId)?.access;
    const query = useQuery({
        queryKey: [...financeEntriesKey(workspaceId), access],
        queryFn: async () => apiData((await api.get<Awaited<ApiResponse<FinanceEntry[]>>>(`${financeUrl(workspaceId)}/entries`)).data),
        enabled: !!workspaceId && !!access,
        refetchInterval: 30000,
    });
    return { entries: query.data ?? [], isLoading: query.isLoading, error: query.error };
}

export function useFinanceBalance(workspace: WorkspaceType, dates: FinanceDateRange) {
    const enabled = (["income", "expense", "savings"] as const).every(kind => canWorkspace(workspace, kind));
    const query = useQuery({
        queryKey: ["finance-balance", workspace.id, workspace.access, dates.start, dates.end],
        queryFn: async () => apiData((await api.get<Awaited<ApiResponse<FinanceBalance>>>(`${financeUrl(workspace.id)}/balance`, { params: dates })).data),
        enabled,
        refetchInterval: 30000,
    });
    return { balance: enabled && !query.error ? query.data : undefined, isLoading: enabled && query.isLoading, error: enabled ? query.error : null, refetch: query.refetch };
}

export function useFinanceMutations(workspaceId: string) {
    const queryClient = useQueryClient();
    const onSuccess = () => Promise.all([
        queryClient.invalidateQueries({ queryKey: financeEntriesKey(workspaceId) }),
        queryClient.invalidateQueries({ queryKey: ["finance-balance", workspaceId] }),
    ]);
    const save = useMutation({
        mutationFn: async ({ id, ...payload }: EntryInput) => {
            const url = `${financeUrl(workspaceId)}/entries`;
            const response = id
                ? await api.patch<Awaited<ApiResponse<FinanceEntry>>>(`${url}/${id}`, payload)
                : await api.post<Awaited<ApiResponse<FinanceEntry>>>(url, payload);
            return apiData(response.data);
        },
        onSuccess,
    });
    const remove = useMutation({
        mutationFn: async (id: string) => apiData((await api.delete<Awaited<ApiResponse<{ id: string }>>>(`${financeUrl(workspaceId)}/entries/${id}`)).data),
        onSuccess,
    });
    return { saveEntry: save.mutateAsync, deleteEntry: remove.mutateAsync, isPending: save.isPending || remove.isPending };
}

export function useRecurringPreview(workspaceId: string, enabled = true) {
    const queryClient = useQueryClient();
    const url = `${financeUrl(workspaceId)}/recurring`;
    const query = useQuery({
        queryKey: recurringKey(workspaceId),
        queryFn: async () => apiData((await api.get<Awaited<ApiResponse<RecurringPreview>>>(url)).data),
        enabled: !!workspaceId && enabled,
    });
    const onSuccess = () => queryClient.invalidateQueries({ queryKey: recurringKey(workspaceId) });
    const save = useMutation({
        mutationFn: async ({ id, ...payload }: TemplateInput) => {
            const response = id
                ? await api.patch<Awaited<ApiResponse<RecurringTemplate>>>(`${url}/${id}`, payload)
                : await api.post<Awaited<ApiResponse<RecurringTemplate>>>(url, payload);
            return apiData(response.data);
        },
        onSuccess,
    });
    const remove = useMutation({
        mutationFn: async (id: string) => apiData((await api.delete<Awaited<ApiResponse<{ id: string }>>>(`${url}/${id}`)).data),
        onSuccess,
    });
    return {
        recurring: (enabled ? query.data : undefined) ?? { templates: [], applications: [] },
        isLoading: enabled && query.isLoading,
        error: enabled ? query.error : null,
        saveTemplate: save.mutateAsync,
        deleteTemplate: remove.mutateAsync,
        isPending: save.isPending || remove.isPending,
    };
}
