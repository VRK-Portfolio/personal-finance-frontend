import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import api from "../libs/axios-interceptor";
import type { WorkspaceType } from "../@types/workspace.type";
import type { ApiResponse } from "../@types/response.type";

export const useWorkspace = () => {
    const {
        data: workspaceData,
        error: workspaceError,
        isLoading: workspaceIsLoading
    } = useQuery({
        queryKey: ['workspace'],
        queryFn: async (): Promise<WorkspaceType[]> => {
            // Replace this with your actual API call to fetch workspace data
            const response = await api.get<ApiResponse<WorkspaceType[]>>('/household/get-all-workspace-by-id');
            if (!response.data) {
                throw new Error('Failed to fetch workspace');
            }
            const json = await response.data;
            return json?.data as WorkspaceType[];
        }
    })
    return { workspaceData, workspaceError, workspaceIsLoading };
}


export const useCreateWorkspace = () => {
    const queryClient = useQueryClient();
    const {mutateAsync, isPending, error} = useMutation({
        mutationFn: async (workspaceData: Partial<WorkspaceType>) => {
            const response = await api.post<ApiResponse<WorkspaceType>>('/household/create', workspaceData);
            if (!response.data) {
                throw new Error('Failed to create workspace');
            }
            const json = await response.data;
            return json?.data as WorkspaceType;
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['workspace'] });
        },
        onError: (error) => {
            return Promise.reject({ message: 'Failed to create workspace', success: false, error});
        }
    });

    return {
        createWorkspace: mutateAsync,
        createWorkspacePending: isPending,
        createWorkspaceError: error
    }
}