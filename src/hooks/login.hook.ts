import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LoginType } from "../@types/login.type";
import type { ApiResponse } from "../@types/response.type";
import api from "../libs/axios-interceptor";
import { useNavigate } from "react-router";
import { isUnauthorized } from "../libs/auth-session";



export const useLogin =  () => {
    const queryClient = useQueryClient();
    const { mutateAsync, error, isPending } = useMutation({
        mutationFn: (param: LoginType) => api.post("/auth/login", param),
        onSuccess: () => queryClient.clear(),
    });

    const onSubmit = async (values: LoginType): ApiResponse => {
        const response = await mutateAsync(values);
        return response.data;
    };

    return { onSubmit, error, isPending };
};

export const useLogout = () => {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const { mutate, error, isPending } = useMutation({
        mutationFn: async () => {
            try {
                const response = await api.post<Awaited<ApiResponse>>("/auth/logout");
                if (response.data?.success !== true) {
                    throw new Error(response.data?.message || "Unable to log out. Please try again.");
                }
            } catch (error) {
                if (!isUnauthorized(error)) throw error;
            }
        },
        onSuccess: () => {
            queryClient.clear();
            void navigate("/login", { replace: true });
        },
    });

    return { onLogout: mutate, error, isPending };
}
