import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse } from "../@types/response.type";
import type { WorkspaceMembers, WorkspaceMemberUser, WorkspacePermissions } from "../@types/workspace-access.type";
import api from "../libs/axios-interceptor";
import { apiData } from "../libs/api";

export function useWorkspaceMembers(workspaceId: string) {
    const queryClient = useQueryClient();
    const url = `/workspace/${workspaceId}/members`;
    const queryKey = ["workspace-members", workspaceId];
    const query = useQuery({
        queryKey,
        queryFn: async () => apiData((await api.get<Awaited<ApiResponse<WorkspaceMembers>>>(url)).data),
    });
    const search = useMutation({
        mutationFn: async (email: string) => apiData((await api.get<Awaited<ApiResponse<(WorkspaceMemberUser & { isMember: boolean }) | null>>>(`${url}/search`, { params: { email } })).data),
    });
    const save = useMutation({
        mutationFn: async (input: { id?: string; userId: string; permissions: WorkspacePermissions }) => {
            const response = input.id
                ? await api.patch<Awaited<ApiResponse>>(`${url}/${input.id}`, { permissions: input.permissions })
                : await api.post<Awaited<ApiResponse>>(url, { userId: input.userId, permissions: input.permissions });
            return apiData(response.data);
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    });
    const remove = useMutation({
        mutationFn: async (id: string) => apiData((await api.delete<Awaited<ApiResponse>>(`${url}/${id}`)).data),
        onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    });
    return { ...query, search, save, remove };
}
