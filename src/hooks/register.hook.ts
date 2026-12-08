import { useMutation } from "@tanstack/react-query"
import api from "../libs/axios-interceptor"
import type { RegisterFormType } from "../@types/register.type"
import type { ApiResponse } from "../@types/response.type"

export const useRegister = () => {
    const { mutateAsync, error, isPending } = useMutation({
        mutationFn: (param: RegisterFormType) => {
            return api.post("/auth/register", param)
        },
        onSuccess: (data) => {
            return data;
        }
    })

        const onSubmit = async (values: RegisterFormType): ApiResponse => {
            const response = await mutateAsync(values);
            return response.data;
        };
    return { error, isPending, onSubmit }
}