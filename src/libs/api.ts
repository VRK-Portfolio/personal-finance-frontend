import axios from "axios";
import type { ApiResponse } from "../@types/response.type";

export const API_BASE_URL = import.meta.env.VITE_API_URL;

export function apiData<T>(response: Awaited<ApiResponse<T>>): T {
    if (!response?.success || response.data === undefined) {
        throw new Error(response?.message || "The server returned an invalid response");
    }
    return response.data;
}

export const extractApiErrorMessage = (error: unknown) => {
    if (axios.isAxiosError<{ message?: string | string[] }>(error)) {
        const message = error.response?.data?.message;
        return Array.isArray(message) ? message.join(". ") : message || error.message;
    }
    if (error instanceof Error) return error.message;
    return "An unknown error occurred";
}