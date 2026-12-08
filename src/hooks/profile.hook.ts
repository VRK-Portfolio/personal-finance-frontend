import { useQuery } from "@tanstack/react-query"
import api from "../libs/axios-interceptor";
import type { ProfileType } from "../@types/profile.type";

export const useProfile = () => {
    const {data, isLoading, error} = useQuery({
        queryKey: ["profile"],
        queryFn: async (): Promise<ProfileType>  => {
            const response = await api.get<ProfileType>("/users/me");
            return response.data;
        }
    });

    return {getProfile: data, isPending: isLoading, profileError: error }
}