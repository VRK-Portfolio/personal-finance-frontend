import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import api from "../libs/axios-interceptor";
import type { CreateWorkspaceType, UpdateWorkspaceType, WorkspaceType } from "../@types/workspace.type";
import type { ApiResponse } from "../@types/response.type";
import { apiData } from "../libs/api";

export const useWorkspace = () => {
    const {
        data: workspaceData,
        error: workspaceError,
        isLoading: workspaceIsLoading
    } = useQuery({
        queryKey: ['workspace'],
        refetchInterval: 30000,
        queryFn: async (): Promise<WorkspaceType[]> => {
            const response = await api.get<Awaited<ApiResponse<WorkspaceType[]>>>('/workspace/get-all-workspace-by-id');
            return apiData(response.data);
        }
    })
    return { workspaceData, workspaceError, workspaceIsLoading };
}


export const useCreateWorkspace = () => {
    const queryClient = useQueryClient();
    const {mutateAsync, isPending, error} = useMutation({
        mutationFn: async (workspaceData: CreateWorkspaceType) => {
            const response = await api.post<Awaited<ApiResponse<WorkspaceType>>>('/workspace/create', workspaceData);
            return apiData(response.data);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['workspace'] });
        }
    });

    return {
        createWorkspace: mutateAsync,
        createWorkspacePending: isPending,
        createWorkspaceError: error
    }
}


export const useUpdateWorkspace = () => {
    const queryClient = useQueryClient();
    const { mutateAsync, isPending, error } = useMutation({
        mutationFn: async (workspaceData: UpdateWorkspaceType) => {
            const response = await api.patch<Awaited<ApiResponse<WorkspaceType>>>('/workspace/update', workspaceData);
            if (!response.data || response.data.success !== true) {
                throw new Error(response.data?.message || 'Failed to update workspace');
            }
            return response.data;
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['workspace'] });
        }
    });

    return {
        updateWorkspace: mutateAsync,
        updateWorkspacePending: isPending,
        updateWorkspaceError: error
    };
};

export const useDeleteWorkspace = () => {
    const queryClient = useQueryClient();
    const { mutateAsync, isPending, error } = useMutation({
        mutationFn: async (id: WorkspaceType["id"]) => {
            const response = await api.delete<Awaited<ApiResponse>>('/workspace/delete', {
                data: { id }
            });
            if (!response.data || response.data.success !== true) {
                throw new Error(response.data?.message || 'Failed to delete workspace');
            }
            return response.data;
        },
        onSuccess: async (_response, id) => {
            queryClient.setQueryData<string | null>(['selected-workspace'], (selectedId) =>
                selectedId === id ? null : selectedId
            );
            queryClient.setQueryData<WorkspaceType[]>(['workspace'], (workspaces) =>
                workspaces?.filter((workspace) => workspace.id !== id)
            );
            await queryClient.invalidateQueries({ queryKey: ['workspace'] });
        }
    });

    return {
        deleteWorkspace: mutateAsync,
        deleteWorkspacePending: isPending,
        deleteWorkspaceError: error
    };
};

export const useGetSelectedWorkspace = () => {
    const queryClient = useQueryClient();
    const { data: selectedWorkspace } = useQuery<string | null>({
        queryKey: ['selected-workspace'],
        queryFn: () => {
           return queryClient.getQueryData<string | null>(['selected-workspace']) ?? null;
        },
        initialData: null,
        gcTime: Infinity
    });

    const setSelectedWorkspaceId = (id: string) => {
        queryClient.setQueryData(['selected-workspace'], id);
        queryClient.invalidateQueries({ queryKey: ['selected-workspace'] });
    }

    return { selectedWorkspace, setSelectedWorkspaceIdFromHook: setSelectedWorkspaceId };
}

export function useActiveWorkspace() {
    const { workspaceData } = useWorkspace();
    const { selectedWorkspace } = useGetSelectedWorkspace();
    return workspaceData?.find((workspace) => workspace.id === selectedWorkspace) ?? workspaceData?.[0];
}