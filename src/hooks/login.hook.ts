import { useMutation } from "@tanstack/react-query";
import type { LoginType } from "../@types/login.type";
import type { ApiResponse } from "../@types/response.type";
import api from "../libs/axios-interceptor";



export const useLogin =  () => {
    const { mutateAsync, error, isPending } = useMutation({
        mutationFn: (param: LoginType) => api.post("/auth/login", param)
    });

    const onSubmit = async (values: LoginType): ApiResponse => {
        const response = await mutateAsync(values);
        return response.data;
    };

    return { onSubmit, error, isPending };
};

export const useLogout = () => {
    const { mutateAsync, error, isPending } = useMutation({
        mutationFn: () => api.post("/auth/logout"),
    });

    const onLogout = async (): ApiResponse => {
        const response = await mutateAsync();
        return response.data;
    };

    return { onLogout, error, isPending };
}
