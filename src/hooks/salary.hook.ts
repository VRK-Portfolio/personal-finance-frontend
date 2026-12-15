import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse } from "../@types/response.type";
import { apiData } from "../libs/api";
import api from "../libs/axios-interceptor";
import { salaryEstimateSchema, salaryPreferencesSchema, salarySchema, type SalaryFormValues, type SalaryValues } from "../libs/salary-calculator";

const preferencesKey = ["salary", "preferences"] as const;

export function useSalaryPreferences() {
    return useQuery({
        queryKey: preferencesKey,
        queryFn: async ({ signal }) => salaryPreferencesSchema.nullable().parse(
            apiData((await api.get<Awaited<ApiResponse<unknown>>>("/salary/preferences", { signal })).data)),
        retry: false,
        staleTime: Infinity,
    });
}

export function useSaveSalaryPreferences() {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async (values: SalaryValues) => salaryPreferencesSchema.parse(
            apiData((await api.put<Awaited<ApiResponse<unknown>>>("/salary/preferences", values)).data)),
        onSuccess: saved => { client.setQueryData(preferencesKey, saved); },
    });
}

export function useSalaryEstimate(form: Partial<SalaryFormValues>, valid: boolean) {
    const serialized = JSON.stringify(form);
    const [debounced, setDebounced] = useState(serialized);
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(serialized), 300);
        return () => clearTimeout(timer);
    }, [serialized]);
    const current = valid && serialized === debounced;
    const query = useQuery({
        queryKey: ["salary", "estimate", debounced],
        queryFn: async ({ signal }) => salaryEstimateSchema.parse(apiData(
            (await api.post<Awaited<ApiResponse<unknown>>>("/salary/calculate", salarySchema.parse(JSON.parse(debounced)), { signal })).data)),
        enabled: current,
        retry: false,
        gcTime: 0,
    });
    return {
        ...query,
        data: current && !query.isError ? query.data : undefined,
        isError: current && query.isError,
        error: current ? query.error : null,
        isCalculating: valid && (!current || query.isPending),
    };
}
